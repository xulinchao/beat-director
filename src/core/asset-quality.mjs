import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

function pngChunks(buffer) {
  const signature = buffer.subarray(0, 8).toString("hex");
  if (signature !== "89504e470d0a1a0a") throw new Error("not a PNG file");
  const chunks = [];
  let offset = 8;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString("ascii");
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    chunks.push({ type, data });
    offset += 12 + length;
    if (type === "IEND") break;
  }
  return chunks;
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function unfilter(raw, width, height, bytesPerPixel) {
  const stride = width * bytesPerPixel;
  const output = Buffer.alloc(stride * height);
  let inputOffset = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[inputOffset];
    inputOffset += 1;
    for (let x = 0; x < stride; x += 1) {
      const value = raw[inputOffset + x];
      const left = x >= bytesPerPixel ? output[y * stride + x - bytesPerPixel] : 0;
      const up = y > 0 ? output[(y - 1) * stride + x] : 0;
      const upperLeft = y > 0 && x >= bytesPerPixel ? output[(y - 1) * stride + x - bytesPerPixel] : 0;
      const decoded = filter === 0
        ? value
        : filter === 1
          ? value + left
          : filter === 2
            ? value + up
            : filter === 3
              ? value + Math.floor((left + up) / 2)
              : filter === 4
                ? value + paeth(left, up, upperLeft)
                : NaN;
      if (!Number.isFinite(decoded)) throw new Error(`unsupported PNG filter ${filter}`);
      output[y * stride + x] = decoded & 0xff;
    }
    inputOffset += stride;
  }
  return output;
}

export function inspectPng(file) {
  const chunks = pngChunks(fs.readFileSync(file));
  const ihdr = chunks.find((chunk) => chunk.type === "IHDR")?.data;
  if (!ihdr) throw new Error("PNG has no IHDR chunk");
  const width = ihdr.readUInt32BE(0);
  const height = ihdr.readUInt32BE(4);
  const bitDepth = ihdr[8];
  const colorType = ihdr[9];
  const hasAlphaChannel = colorType === 4 || colorType === 6;
  const result = { width, height, bit_depth: bitDepth, color_type: colorType, has_alpha_channel: hasAlphaChannel };
  if (!hasAlphaChannel || bitDepth !== 8) {
    return { ...result, transparent_ratio: 0, corner_transparent: false, edge_opaque_ratio: 1, ok: false };
  }
  const bytesPerPixel = colorType === 6 ? 4 : 2;
  const compressed = Buffer.concat(chunks.filter((chunk) => chunk.type === "IDAT").map((chunk) => chunk.data));
  const pixels = unfilter(zlib.inflateSync(compressed), width, height, bytesPerPixel);
  let transparent = 0;
  let opaquePixels = 0;
  let palePixels = 0;
  let paleMinX = width;
  let paleMinY = height;
  let paleMaxX = -1;
  let paleMaxY = -1;
  let inkWeight = 0;
  let inkWeightedX = 0;
  let inkWeightedY = 0;
  let edgeOpaque = 0;
  let edgeCount = 0;
  let minOpaqueX = width;
  let minOpaqueY = height;
  let maxOpaqueX = -1;
  let maxOpaqueY = -1;
  let alphaWeight = 0;
  let weightedX = 0;
  let weightedY = 0;
  const alphaAt = (x, y) => pixels[(y * width + x) * bytesPerPixel + bytesPerPixel - 1];
  const colorAt = (x, y) => {
    const offset = (y * width + x) * bytesPerPixel;
    if (colorType === 6) return [pixels[offset], pixels[offset + 1], pixels[offset + 2]];
    const gray = pixels[offset];
    return [gray, gray, gray];
  };
  const isPaleNeutral = (rgb) => {
    const [red, green, blue] = rgb;
    const maximum = Math.max(red, green, blue);
    const minimum = Math.min(red, green, blue);
    return (red + green + blue) / 3 >= 180 && maximum - minimum <= 48;
  };
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = alphaAt(x, y);
      if (alpha < 250) transparent += 1;
      if (alpha > 16) {
        opaquePixels += 1;
        minOpaqueX = Math.min(minOpaqueX, x);
        minOpaqueY = Math.min(minOpaqueY, y);
        maxOpaqueX = Math.max(maxOpaqueX, x);
        maxOpaqueY = Math.max(maxOpaqueY, y);
        alphaWeight += alpha;
        weightedX += x * alpha;
        weightedY += y * alpha;
        if (isPaleNeutral(colorAt(x, y))) {
          palePixels += 1;
          paleMinX = Math.min(paleMinX, x);
          paleMinY = Math.min(paleMinY, y);
          paleMaxX = Math.max(paleMaxX, x);
          paleMaxY = Math.max(paleMaxY, y);
        } else {
          inkWeight += alpha;
          inkWeightedX += x * alpha;
          inkWeightedY += y * alpha;
        }
      }
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        edgeCount += 1;
        if (alpha > 16) edgeOpaque += 1;
      }
    }
  }
  const corners = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]];
  const cornerTransparent = corners.every(([x, y]) => alphaAt(x, y) < 16);
  const transparentRatio = transparent / (width * height);
  const edgeOpaqueRatio = edgeCount ? edgeOpaque / edgeCount : 1;
  const hasSubject = maxOpaqueX >= minOpaqueX && maxOpaqueY >= minOpaqueY && alphaWeight > 0;
  const opaqueBbox = hasSubject ? {
    x: Number((minOpaqueX / width).toFixed(4)),
    y: Number((minOpaqueY / height).toFixed(4)),
    w: Number(((maxOpaqueX - minOpaqueX + 1) / width).toFixed(4)),
    h: Number(((maxOpaqueY - minOpaqueY + 1) / height).toFixed(4)),
  } : null;
  const alphaCentroid = hasSubject ? {
    x: Number((((weightedX / alphaWeight) / Math.max(1, width - 1)) * 2 - 1).toFixed(4)),
    y: Number((((weightedY / alphaWeight) / Math.max(1, height - 1)) * 2 - 1).toFixed(4)),
  } : null;
  const opaqueRatio = opaquePixels / (width * height);
  const paleRatio = opaquePixels ? palePixels / opaquePixels : 0;
  const paleBBox = palePixels ? {
    x: Number((paleMinX / width).toFixed(4)),
    y: Number((paleMinY / height).toFixed(4)),
    w: Number(((paleMaxX - paleMinX + 1) / width).toFixed(4)),
    h: Number(((paleMaxY - paleMinY + 1) / height).toFixed(4)),
  } : null;
  const paleFillSuspected = Boolean(
    hasSubject
    && opaqueRatio >= 0.25
    && paleRatio >= 0.55
    && paleBBox
    && paleBBox.w >= opaqueBbox.w * 0.85
    && paleBBox.h >= opaqueBbox.h * 0.85,
  );
  const inkCentroid = inkWeight > 0 ? {
    x: Number((((inkWeightedX / inkWeight) / Math.max(1, width - 1)) * 2 - 1).toFixed(4)),
    y: Number((((inkWeightedY / inkWeight) / Math.max(1, height - 1)) * 2 - 1).toFixed(4)),
  } : null;
  const inkMassCentered = !inkCentroid || (Math.abs(inkCentroid.x) <= 0.28 && Math.abs(inkCentroid.y) <= 0.28);
  const edgeClearance = hasSubject ? {
    left: Number((minOpaqueX / width).toFixed(4)),
    right: Number(((width - 1 - maxOpaqueX) / width).toFixed(4)),
    top: Number((minOpaqueY / height).toFixed(4)),
    bottom: Number(((height - 1 - maxOpaqueY) / height).toFixed(4)),
  } : null;
  return {
    ...result,
    transparent_ratio: Number(transparentRatio.toFixed(4)),
    corner_transparent: cornerTransparent,
    edge_opaque_ratio: Number(edgeOpaqueRatio.toFixed(4)),
    opaque_bbox: opaqueBbox,
    alpha_centroid: alphaCentroid,
    ink_centroid: inkCentroid,
    pale_fill_suspected: paleFillSuspected,
    pale_ratio: Number(paleRatio.toFixed(4)),
    ink_mass_centered: inkMassCentered,
    edge_clearance: edgeClearance,
    ok: cornerTransparent
      && transparentRatio >= 0.2
      && edgeOpaqueRatio <= 0.08
      && !paleFillSuspected
      && inkMassCentered,
  };
}

export function assessCompositionAdherence(inspection = {}, composition = {}) {
  const issues = [];
  const centroid = inspection.alpha_centroid;
  const clearance = inspection.edge_clearance;
  if (!centroid || !clearance) return issues;
  const add = (code, message) => issues.push({ code, severity: "warning", message });
  const expectedX = Number(composition.balance?.x || 0);
  const expectedY = Number(composition.balance?.y || 0);
  const horizontalMismatch = expectedX < -0.15
    ? centroid.x > -0.08
    : expectedX > 0.15
      ? centroid.x < 0.08
      : Math.abs(centroid.x) > 0.24;
  const verticalMismatch = expectedY < -0.15
    ? centroid.y > -0.08
    : expectedY > 0.15
      ? centroid.y < 0.08
      : Math.abs(centroid.y) > 0.24;
  if (horizontalMismatch || verticalMismatch) {
    add(
      "asset_balance_mismatch",
      `生成主体的 alpha 重心 (${centroid.x}, ${centroid.y}) 没有执行声明重心 (${expectedX}, ${expectedY})。`,
    );
  }
  const region = composition.negative_space?.region;
  const sideGap = 0.04;
  const negativeMismatch = region === "left"
    ? clearance.left < clearance.right + sideGap
    : region === "right"
      ? clearance.right < clearance.left + sideGap
      : region === "top"
        ? clearance.top < clearance.bottom + sideGap
        : region === "bottom"
          ? clearance.bottom < clearance.top + sideGap
          : false;
  if (negativeMismatch) {
    add(
      "asset_negative_space_mismatch",
      `生成主体没有把主要画布级留白落实在 ${region}；实际边距 left=${clearance.left}, right=${clearance.right}, top=${clearance.top}, bottom=${clearance.bottom}。`,
    );
  }
  const minimumClearance = Math.min(clearance.left, clearance.right, clearance.top, clearance.bottom);
  if (
    composition.boundary?.behavior === "closed"
    && composition.crop === "whole"
    && minimumClearance < 0.015
  ) {
    add(
      "asset_boundary_clearance_low",
      `完整闭合主体距离画布边缘仅 ${(minimumClearance * 100).toFixed(1)}%，容易暴露素材边界。`,
    );
  }
  return issues;
}

export function inspectImageAsset(file, mode) {
  const extension = path.extname(file).toLowerCase();
  if (extension === ".svg") {
    return {
      kind: "svg",
      mode,
      ok: true,
      note: "SVG is treated as a vector asset; transparency is verified by the renderer.",
    };
  }
  if (extension !== ".png") {
    return {
      kind: extension.slice(1) || "unknown",
      mode,
      ok: mode === "full-image",
      error: mode === "enclosed" ? "enclosed assets must be transparent PNG or SVG" : null,
    };
  }
  const png = inspectPng(file);
  if (mode === "full-image") {
    return {
      kind: "png",
      mode,
      ...png,
      ok: png.width > 0 && png.height > 0,
    };
  }
  return {
    kind: "png",
    mode,
    ...png,
      error: png.ok ? null : "enclosed PNG requires real transparency, clean edges, centered ink mass, and no suspected cream/paper fill",
  };
}

export function validateStoryboardAssets(root, storyboard, options = {}) {
  const issues = [];
  for (const beat of storyboard.beats || []) {
    const mode = beat.visual_mode || storyboard.mode;
    const assets = [
      { file: beat.scene?.image_file, owner: `${beat.beat_id}.scene`, composition: beat.scene?.composition },
      ...(beat.props || []).map((prop) => ({
        file: prop.image_file,
        owner: `${beat.beat_id}.prop.${prop.id}`,
        composition: null,
      })),
    ].filter((item) => item.file);
    for (const asset of assets) {
      const absolute = path.join(root, asset.file);
      if (!fs.existsSync(absolute)) {
        if (!options.allowMissing) issues.push({ severity: "error", code: "asset_missing", owner: asset.owner, file: asset.file });
        continue;
      }
      try {
        const inspection = inspectImageAsset(absolute, mode);
        if (!inspection.ok) {
          issues.push({
            severity: "error",
            code: mode === "enclosed" ? "enclosed_alpha_invalid" : "full_image_invalid",
            owner: asset.owner,
            file: asset.file,
            message: inspection.error,
            inspection,
          });
        }
        if (mode === "enclosed" && asset.composition && inspection.ok) {
          for (const issue of assessCompositionAdherence(inspection, asset.composition)) {
            issues.push({
              ...issue,
              owner: asset.owner,
              file: asset.file,
              inspection,
            });
          }
        }
        if (mode === "full-image" && inspection.width && inspection.height) {
          const canvasRatio = Number(storyboard.canvas?.width || 1) / Number(storyboard.canvas?.height || 1);
          const imageRatio = inspection.width / inspection.height;
          if (Math.abs(imageRatio - canvasRatio) / canvasRatio > 0.35) {
            issues.push({
              severity: "error",
              code: "full_image_aspect_mismatch",
              owner: asset.owner,
              file: asset.file,
              message: "full-image source aspect differs too far from the approved canvas for safe cover cropping",
              inspection,
            });
          }
        }
      } catch (error) {
        issues.push({
          severity: "error",
          code: "asset_inspection_failed",
          owner: asset.owner,
          file: asset.file,
          message: error.message,
        });
      }
    }
  }
  return { issues, blocking: issues.some((issue) => issue.severity === "error") };
}

export function renderHyperframesTimeline() {
  return `
      window.__timelines = window.__timelines || {};
      var tl = gsap.timeline({ paused: true });
      var clips = Array.from(document.querySelectorAll(".scene-clip"));

      function sceneEnterVars(type, enclosed, layoutX, layoutY, contentCenterX, contentCenterY) {
        var base = { opacity: 0, x: layoutX, y: layoutY, scale: 1 };
        // Enclosed assets own their persistent visual anchor through the CSS
        // individual translate property. GSAP only supplies motion deltas.
        if (!enclosed) {
          base.xPercent = -contentCenterX;
          base.yPercent = -contentCenterY;
        }
        if (type === "none") base.opacity = 1;
        if (type === "fade_scale") base.scale = 0.94;
        if (type === "slide_left") base.x = layoutX + 80;
        if (type === "slide_right") base.x = layoutX - 80;
        if (type === "rise") base.y = layoutY + 44;
        return base;
      }

      function sceneFinalVars(enclosed, layoutX, layoutY, contentCenterX, contentCenterY) {
        var base = {
          opacity: 1,
          x: layoutX,
          y: layoutY,
          scale: 1
        };
        if (!enclosed) {
          base.xPercent = -contentCenterX;
          base.yPercent = -contentCenterY;
        }
        return base;
      }

      function layerEnterVars(type, scale) {
        var vars = { opacity: type === "none" ? 1 : 0, x: 0, y: 0, scale: scale };
        if (type === "fade_scale") vars.scale = scale * 0.92;
        if (type === "slide_left") vars.x = 54;
        if (type === "slide_right") vars.x = -54;
        if (type === "rise" || type === "reveal") vars.y = 24;
        if (type === "slap") { vars.y = 18; vars.scale = scale * 0.84; }
        // rise_lines / stagger_list: shell fades only; lines carry the choreography.
        return vars;
      }

      function layerEase(type) {
        return type === "slap" ? "power4.out" : type === "none" ? "none" : "power3.out";
      }

      function formatMetricValue(value, decimals) {
        var fixed = Number(value).toFixed(Math.max(0, Math.min(3, decimals)));
        var parts = fixed.split(".");
        parts[0] = parts[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g, ",");
        return parts.join(".");
      }

      clips.forEach(function(clip, index) {
        var renderStart = parseFloat(clip.dataset.start);
        var renderDuration = parseFloat(clip.dataset.duration);
        var renderEnd = parseFloat(clip.dataset.renderEnd || String(renderStart + renderDuration));
        var beatStart = parseFloat(clip.dataset.beatStart);
        var beatEnd = parseFloat(clip.dataset.beatEnd);
        var transitionType = clip.dataset.transitionIn || "none";
        var transitionDuration = parseFloat(clip.dataset.transitionDuration || "0");
        var previous = clips[index - 1];
        var img = clip.querySelector(".primary-scene-motion") || clip.querySelector(".primary-scene");
        var attentionRelay = { scene: {}, windows: [] };
        try {
          attentionRelay = JSON.parse(clip.dataset.attentionRelay || "{}");
        } catch (_error) {
          attentionRelay = { scene: {}, windows: [] };
        }
        var attentionByDomId = new Map((attentionRelay.windows || []).map(function(window) {
          return [window.dom_id, window];
        }));
        var enclosed = clip.classList.contains("enclosed-clip");
        var layoutX = parseFloat(img.dataset.layoutX || "0");
        var layoutY = parseFloat(img.dataset.layoutY || "0");
        var contentCenterX = parseFloat(img.dataset.contentCenterX || "50");
        var contentCenterY = parseFloat(img.dataset.contentCenterY || "50");
        var enter = img.dataset.motionEnter || "fade";
        var enterDuration = Math.max(0, parseFloat(img.dataset.motionEnterDuration || "0.4"));
        var enterDelay = Math.max(0, parseFloat(img.dataset.motionEnterDelay || "0"));
        var enterEase = img.dataset.motionEnterEase || "power3.out";
        var hold = img.dataset.motionHold || "none";
        var holdEase = img.dataset.motionHoldEase || "sine.inOut";
        var emphasis = img.dataset.motionEmphasis || "none";
        var emphasisAt = Math.max(0, Math.min(1, parseFloat(img.dataset.motionEmphasisAt || "0.55")));
        var emphasisDuration = Math.max(0.12, parseFloat(img.dataset.motionEmphasisDuration || "0.3"));
        var exit = img.dataset.motionExit || "none";
        var exitDuration = Math.max(0, parseFloat(img.dataset.motionExitDuration || "0.35"));
        var exitEase = img.dataset.motionExitEase || "power2.in";
        var handoffEase = img.dataset.motionHandoffEase || "power2.inOut";
        var intensity = Math.max(0, parseFloat(img.dataset.motionIntensity || "0"));
        if (attentionRelay.scene && attentionRelay.scene.effective_hold) hold = attentionRelay.scene.effective_hold;
        if (attentionRelay.scene && Number.isFinite(Number(attentionRelay.scene.effective_intensity))) {
          intensity = Math.max(0, Number(attentionRelay.scene.effective_intensity));
        }
        var transitionEnd = renderStart + transitionDuration;

        tl.set(clip, { opacity: index === 0 ? 1 : 0, xPercent: 0, scale: 1 }, renderStart);

        if (index > 0 && transitionDuration > 0 && transitionType !== "none") {
          if (transitionType === "push_left" || transitionType === "push_right") {
            var direction = transitionType === "push_left" ? 1 : -1;
            tl.fromTo(clip,
              { opacity: 1, xPercent: direction * 100 },
              { opacity: 1, xPercent: 0, duration: transitionDuration, ease: handoffEase, immediateRender: false },
              renderStart);
            tl.to(previous,
              { opacity: 1, xPercent: direction * -100, duration: transitionDuration, ease: handoffEase, overwrite: "auto" },
              renderStart);
            tl.set(previous, { opacity: 0 }, renderStart + transitionDuration);
          } else if (transitionType === "scale_swap") {
            tl.fromTo(clip,
              { opacity: 0, scale: 1.06 },
              { opacity: 1, scale: 1, duration: transitionDuration, ease: handoffEase, immediateRender: false },
              renderStart);
            tl.to(previous,
              { opacity: 0, scale: 0.94, duration: transitionDuration, ease: handoffEase, overwrite: "auto" },
              renderStart);
          } else {
            tl.fromTo(clip,
              { opacity: 0 },
              { opacity: 1, duration: transitionDuration, ease: "power1.inOut", immediateRender: false },
              renderStart);
            tl.to(previous,
              { opacity: 0, duration: transitionDuration, ease: "power1.inOut", overwrite: "auto" },
              renderStart);
          }
        } else {
          tl.set(clip, { opacity: 1 }, renderStart);
        }

        var entranceStart = index > 0 && transitionDuration > 0 ? renderStart : beatStart + enterDelay;
        var availableEntrance = index > 0 && transitionDuration > 0 ? transitionDuration : enterDuration;
        var actualEnterDuration = Math.min(enterDuration, Math.max(0, availableEntrance));
        if (attentionRelay.scene && Number.isFinite(Number(attentionRelay.scene.effective_enter_end))) {
          var relayEnterAvailable = beatStart + Number(attentionRelay.scene.effective_enter_end) - entranceStart;
          actualEnterDuration = Math.min(actualEnterDuration, Math.max(0, relayEnterAvailable));
        }
        var effectiveEnter = enter;
        if (!enclosed && index > 0 && transitionDuration > 0) {
          if ((transitionType === "push_left" || transitionType === "push_right")
            && (enter === "slide_left" || enter === "slide_right")) effectiveEnter = "none";
          if (transitionType === "scale_swap" && enter === "fade_scale") effectiveEnter = "none";
          if (transitionType === "crossfade" && enter === "fade") effectiveEnter = "none";
        }
        if (effectiveEnter === "none") actualEnterDuration = 0;
        var fromVars = sceneEnterVars(effectiveEnter, enclosed, layoutX, layoutY, contentCenterX, contentCenterY);
        var toVars = sceneFinalVars(enclosed, layoutX, layoutY, contentCenterX, contentCenterY);
        toVars.duration = actualEnterDuration;
        toVars.ease = effectiveEnter === "none" ? "none" : enterEase;
        // Establish the visual anchor at the exact entrance frame before tweening.
        // A deferred fromTo() leaves the raw left/top positioned image visible on
        // exact seeks (especially t=0), so its top-left corner appears at stage
        // center until the entrance finishes.
        tl.set(img, fromVars, entranceStart);
        tl.to(img, toVars, entranceStart);

        var holdStart = index === 0 ? beatStart + actualEnterDuration : Math.max(beatStart, transitionEnd);
        var finalExitDuration = index === clips.length - 1 && exit === "fade" ? Math.min(exitDuration, Math.max(0, renderEnd - holdStart)) : 0;
        var holdDuration = Math.max(0.1, renderEnd - holdStart - finalExitDuration);
        var drift = Math.round(80 * intensity);
        var holdVars = { duration: holdDuration, ease: "none" };
        var authoredKeyframes = [];
        try {
          authoredKeyframes = JSON.parse(img.dataset.motionKeyframes || "[]");
        } catch (_error) {
          authoredKeyframes = [];
        }
        if (attentionRelay.scene && attentionRelay.scene.suppress_keyframes) authoredKeyframes = [];

        if (hold === "slow_pan_left") holdVars.x = layoutX - drift;
        else if (hold === "slow_pan_right") holdVars.x = layoutX + drift;
        else if (hold === "slow_pull_out") holdVars.scale = Math.max(0.9, 1 - intensity * 0.12);
        else if (hold === "slow_push_in") holdVars.scale = 1 + intensity * 0.18;
        else if (hold === "gentle_float") { holdVars.y = layoutY - Math.max(4, drift * 0.22); holdVars.ease = holdEase; }
        else if (hold === "near_still") { holdVars.y = layoutY - Math.max(2, drift * 0.08); holdVars.ease = holdEase; }

        if (authoredKeyframes.length) {
          authoredKeyframes.forEach(function(frame) {
            var at = Math.max(0, Number(frame.at) || 0);
            var duration = Math.max(0.12, Number(frame.duration) || 0.6);
            var vars = {
              x: layoutX + (Number(frame.x) || 0),
              y: layoutY + (Number(frame.y) || 0),
              scale: Number.isFinite(Number(frame.scale)) ? Number(frame.scale) : 1,
              duration: duration,
              ease: frame.ease || "power2.inOut",
              overwrite: "auto"
            };
            tl.to(img, vars, beatStart + at);
          });
        } else if (hold !== "none") {
          tl.to(img, holdVars, holdStart);
        }
        var emphasisLayer = clip.querySelector(".scene-emphasis");
        if (emphasisLayer && emphasis !== "none") {
          var emphasisStart = beatStart + Math.max(0, beatEnd - beatStart) * emphasisAt;
          tl.fromTo(
            emphasisLayer,
            { opacity: 0, scale: 0.96 },
            { opacity: emphasis === "pulse" ? 0.72 : 0.48, scale: 1, duration: emphasisDuration, ease: "power3.out", immediateRender: false },
            emphasisStart);
          tl.to(emphasisLayer, { opacity: 0, duration: Math.min(0.22, emphasisDuration), ease: "power2.in" }, emphasisStart + emphasisDuration);
        }

        clip.querySelectorAll(".support-layer").forEach(function(layer) {
          var attentionWindow = attentionByDomId.get(layer.id) || null;
          var attentionStatic = attentionWindow && attentionWindow.mode === "secondary-static";
          var layerStart = beatStart + parseFloat(layer.dataset.layerStart || "0");
          var layerDuration = parseFloat(layer.dataset.layerDuration || Math.max(0.1, beatEnd - layerStart));
          var layerEnd = Math.min(beatEnd, layerStart + Math.max(0.1, layerDuration));
          var layerScale = parseFloat(getComputedStyle(layer).getPropertyValue("--layer-scale") || "1");
          var layerEnter = layer.dataset.layerEnter || "fade";
          if (attentionStatic) layerEnter = "none";
          var layerExit = layer.dataset.layerExit || "fade";
          var requestedEnterDuration = parseFloat(layer.dataset.layerEnterDuration || "0.4");
          var requestedExitDuration = parseFloat(layer.dataset.layerExitDuration || "0.24");
          var layerEnterDuration = Math.min(requestedEnterDuration, Math.max(0.12, layerEnd - layerStart));
          if (attentionWindow && attentionWindow.mode === "primary-motion") {
            layerEnterDuration = Math.min(layerEnterDuration, Math.max(0.01, Number(attentionWindow.end) - Number(attentionWindow.start)));
          }
          var linesCarryEnter = layerEnter === "rise_lines" || layerEnter === "stagger_list";
          if (linesCarryEnter) layerEnterDuration = Math.min(layerEnterDuration, 0.26);
          var layerExitDuration = layerExit === "fade" ? Math.min(requestedExitDuration, Math.max(0, layerEnd - layerStart - layerEnterDuration)) : 0;
          var layerEnterEase = layer.dataset.layerEnterEase || layerEase(layerEnter);
          var layerFrom = layerEnterVars(layerEnter, layerScale);
          var layerTo = { opacity: 1, x: 0, y: 0, scale: layerScale, duration: layerEnterDuration, ease: layerEnterEase, immediateRender: false };

          tl.fromTo(layer, layerFrom, layerTo, layerStart);

          if (attentionWindow
            && attentionWindow.mode === "primary-motion"
            && layer.classList.contains("prop-layer")) {
            var focusOpacity = attentionWindow.scene_state === "deemphasized" ? 0.56 : 0.82;
            var focusSaturation = attentionWindow.scene_state === "deemphasized" ? 0.62 : 0.78;
            var focusStart = Math.max(beatStart, layerStart - 0.12);
            var focusEnd = beatStart + Number(attentionWindow.end);
            tl.to(img, {
              opacity: focusOpacity,
              filter: "saturate(" + focusSaturation + ")",
              duration: 0.18,
              ease: "power2.out",
              overwrite: "auto"
            }, focusStart);
            if (attentionWindow.release_scene) {
              tl.to(img, {
                opacity: 1,
                filter: "none",
                duration: 0.22,
                ease: "power2.inOut",
                overwrite: "auto"
              }, focusEnd);
            }
          }

          if (layer.classList.contains("text-card") && !attentionStatic) {
            var strategy = layer.dataset.cardOcclusion || "orbit";
            var anchor = layer.dataset.cardAnchor || "right";
            var preserveFullImage = clip.classList.contains("full-image-clip");
            var handoffStart = Math.max(beatStart, layerStart - 0.16);
            var restoreAt = Math.max(handoffStart, layerEnd - Math.max(0.28, layerExitDuration));
            if (strategy === "handoff_hide") {
              tl.to(img, { opacity: preserveFullImage ? 0.34 : 0.14, scale: preserveFullImage ? 1.012 : 0.9, duration: 0.3, ease: "power2.out", overwrite: "auto" }, handoffStart);
              tl.to(img, { opacity: 1, scale: 1.012, filter: "none", duration: 0.3, ease: "power2.inOut", overwrite: "auto" }, restoreAt);
            } else if (strategy === "takeover") {
              // Card owns the stage: scene nearly exits, then returns after the board.
              tl.to(img, { opacity: preserveFullImage ? 0.28 : 0.08, scale: preserveFullImage ? 1.012 : 0.82, duration: 0.36, ease: "power2.out", overwrite: "auto" }, handoffStart);
              tl.to(img, { opacity: 1, scale: 1.012, filter: "none", duration: 0.32, ease: "power2.inOut", overwrite: "auto" }, restoreAt);
            } else if (strategy === "deemphasize_scene") {
              tl.to(img, { opacity: preserveFullImage ? 0.48 : 0.48, scale: preserveFullImage ? 1.012 : 0.94, duration: 0.28, ease: "power2.out", overwrite: "auto" }, handoffStart);
              tl.to(img, { opacity: 1, scale: 1.012, filter: "none", duration: 0.3, ease: "power2.inOut", overwrite: "auto" }, restoreAt);
            } else if (strategy === "orbit" || strategy === "callout") {
              // Rail cards temporarily borrow stage space; keep the resting
              // layout centered before/after the card and clear a readable gutter
              // on the same axis as the authored rail.
              // Card width is compiled server-side, so no render-time DOM measuring
              // is needed and wide cards can yield more stage space safely.
              var orbitCardOnLeft = anchor.indexOf("left") >= 0;
              var orbitCardOnTop = anchor.indexOf("top") >= 0;
              var orbitCardIsVertical = orbitCardOnTop;
              var orbitCardWidth = parseFloat(layer.dataset.cardWidth || "480");
              var orbitMagnitude = orbitCardWidth >= 560 ? 270 : orbitCardWidth >= 460 ? 250 : 225;
              var orbitSceneScale = preserveFullImage ? 1.012 : orbitCardIsVertical ? 0.6 : orbitCardWidth >= 560 ? 0.8 : 0.84;
              var orbitShiftX = orbitCardOnLeft ? orbitMagnitude : -orbitMagnitude;
              var orbitShiftY = orbitCardOnTop ? 320 : 0;
              tl.to(img, {
                x: preserveFullImage ? layoutX : layoutX + (orbitCardIsVertical ? 0 : orbitShiftX),
                y: preserveFullImage ? layoutY : layoutY + orbitShiftY,
                scale: orbitSceneScale,
                duration: 0.32,
                ease: "power2.out",
                overwrite: "auto"
              }, handoffStart);
              tl.to(img, { x: layoutX, y: layoutY, scale: 1, filter: "none", duration: 0.3, ease: "power2.inOut", overwrite: "auto" }, restoreAt);
            } else if (strategy === "shift_scene" || strategy === "split_stage") {
              var cardOnLeft = anchor.indexOf("left") >= 0;
              // Bring rail cards and their scene into one visual group. Split-stage
              // keeps the stronger clearance; ordinary shifts use a tighter gutter.
              var shiftMagnitude = strategy === "split_stage" ? 320 : 270;
              var shiftX = cardOnLeft ? shiftMagnitude : -shiftMagnitude;
              tl.to(img, { x: preserveFullImage ? layoutX : layoutX + shiftX, scale: preserveFullImage ? 1.012 : strategy === "split_stage" ? 0.84 : 0.92, duration: 0.34, ease: "power2.out", overwrite: "auto" }, handoffStart);
              tl.to(img, { x: layoutX, scale: 1.012, filter: "none", duration: 0.3, ease: "power2.inOut", overwrite: "auto" }, restoreAt);
            }
            if (preserveFullImage) {
              // Full-image scenes are complete story pages, not a crop that can
              // be moved aside. Keep their geometric cover invariant while the
              // card owns attention through opacity and its own motion.
              tl.to(img, {
                x: layoutX,
                y: layoutY,
                scale: 1.012,
                duration: Math.max(0.1, layerEnd - handoffStart),
                ease: "none",
                overwrite: "auto"
              }, handoffStart);
            }
            // Relay: previous same-anchor cards soften so the new arrival owns attention.
            if (layer.dataset.cardRelay === "1") {
              var slot = parseInt(layer.dataset.cardRelaySlot || "0", 10);
              if (slot > 0) {
                clip.querySelectorAll('.text-card[data-card-relay="1"]').forEach(function(prev) {
                  var prevSlot = parseInt(prev.dataset.cardRelaySlot || "0", 10);
                  var prevStart = beatStart + parseFloat(prev.dataset.layerStart || "0");
                  var prevDuration = parseFloat(prev.dataset.layerDuration || Math.max(0.1, beatEnd - prevStart));
                  var prevEnd = Math.min(beatEnd, prevStart + Math.max(0.1, prevDuration));
                  if (prevSlot < slot && prevEnd > layerStart) {
                    tl.to(prev, { opacity: 0.38, scale: 0.94, duration: 0.28, ease: "power2.out", overwrite: "auto" }, layerStart);
                  }
                });
              }
            }
            var bar = layer.querySelector(".card-bar");
            var isCenteredCard = layer.classList.contains("quote")
              || layer.classList.contains("closing")
              || layer.classList.contains("is-takeover");
            if (bar) {
              var barOrigin = isCenteredCard ? "center center" : "left center";
              tl.set(bar, { scaleX: 0, transformOrigin: barOrigin }, layerStart);
              tl.to(bar, { scaleX: 1, duration: 0.4, ease: "power3.out" }, layerStart + Math.max(0.28, layerEnterDuration * 0.65));
            }
            var title = layer.querySelector(".card-title");
            var lines = layer.querySelectorAll(".card-line");
            var marks = layer.querySelectorAll(".line-mark");
            var ornaments = layer.querySelectorAll(".card-paper-ornament");
            var ceremonialFrame = layer.querySelector(".card-ceremonial-frame");
            var stagger = Math.max(0.03, Math.min(0.6, parseFloat(layer.dataset.layerStagger || "0.08")));
            var typeInAt = layerStart + Math.max(0.18, layerEnterDuration * 0.45);
            var structuralLinesOwnEnter = false;
            var structuralTitleOwnEnter = false;
            var numberRecipe = layer.dataset.numberRecipe || "";
            var listRecipe = layer.dataset.listRecipe || "";
            var contrastRecipe = layer.dataset.contrastRecipe || "";
            var semanticRecipe = layer.dataset.semanticRecipe || "";
            var motionRecipe = layer.dataset.motionRecipe || "";

            if (numberRecipe === "number-reveal") {
              structuralLinesOwnEnter = true;
              var numberValueNode = layer.querySelector(".bd-number-value");
              var numberUnit = layer.querySelector(".bd-number-unit");
              var numberProgress = layer.querySelector(".bd-number-progress-fill");
              var numberExplanation = layer.querySelectorAll(".bd-number-explanation");
              var numberTarget = Number(layer.dataset.numberValue || "0");
              var numberDecimals = parseInt(layer.dataset.numberDecimals || "0", 10);
              var authoredCountDuration = Math.max(0.08, Number(layer.dataset.numberCountDuration || "0.7"));
              var authoredSettleDuration = Math.max(0.08, Number(layer.dataset.numberSettleDuration || "0.22"));
              var numberBudget = attentionWindow && attentionWindow.mode === "primary-motion"
                ? Math.max(0.18, Number(attentionWindow.end) - Number(attentionWindow.start))
                : 0.18 + authoredCountDuration + authoredSettleDuration;
              var numberLead = Math.min(0.18, Math.max(0.08, numberBudget * 0.16));
              var numberSettleDuration = Math.min(authoredSettleDuration, Math.max(0.08, numberBudget * 0.24));
              var numberCountDuration = Math.min(authoredCountDuration, Math.max(0.08, numberBudget - numberLead - numberSettleDuration));
              var numberStart = layerStart + numberLead;
              var numberEnd = numberStart + numberCountDuration;
              var numberState = { value: 0 };
              if (numberValueNode) {
                tl.set(numberValueNode, { opacity: 1, scale: 1, transformOrigin: "left bottom" }, layerStart);
                tl.to(numberState, {
                  value: numberTarget,
                  duration: numberCountDuration,
                  ease: "power2.out",
                  onUpdate: function() {
                    numberValueNode.textContent = formatMetricValue(numberState.value, numberDecimals);
                  }
                }, numberStart);
                tl.to(numberValueNode, { scale: 1.045, duration: numberSettleDuration * 0.42, ease: "power2.out" }, numberEnd);
                tl.to(numberValueNode, { scale: 1, duration: numberSettleDuration * 0.58, ease: "power2.inOut" }, numberEnd + numberSettleDuration * 0.42);
              }
              if (numberUnit) {
                var unitDelay = Math.min(numberCountDuration * 0.7, Math.max(0.06, Number(layer.dataset.numberUnitDelay || "0.13")));
                tl.set(numberUnit, { opacity: 0, y: 12 }, layerStart);
                tl.to(numberUnit, { opacity: 1, y: 0, duration: 0.24, ease: "power2.out" }, numberStart + unitDelay);
              }
              if (numberProgress) {
                var progressRatio = Math.max(0, Math.min(1, Number(layer.dataset.numberProgressRatio || "0")));
                var progressDuration = Math.min(numberCountDuration, Math.max(0.08, Number(layer.dataset.numberProgressDuration || String(numberCountDuration))));
                tl.set(numberProgress, { scaleX: 0, transformOrigin: "left center" }, layerStart);
                tl.to(numberProgress, { scaleX: progressRatio, duration: progressDuration, ease: "power2.out" }, numberStart);
              }
              if (numberExplanation.length) {
                tl.set(numberExplanation, { opacity: 0, y: 16 }, layerStart);
                tl.to(numberExplanation, {
                  opacity: 1,
                  y: 0,
                  duration: 0.28,
                  ease: "power2.out",
                  stagger: 0
                }, numberEnd + numberSettleDuration * 0.35);
              }
            }

            if (listRecipe === "list-sequence" && lines.length) {
              structuralLinesOwnEnter = true;
              var listItemEnter = Math.max(0.12, Number(layer.dataset.listItemEnter || "0.3"));
              var listItemGap = Math.max(listItemEnter, Number(layer.dataset.listItemGap || "0.5"));
              var listPreviousDim = Math.max(0.12, Number(layer.dataset.listPreviousDim || "0.22"));
              var listLead = 0.18;
              var listBudget = attentionWindow && attentionWindow.mode === "primary-motion"
                ? Math.max(listItemEnter, Number(attentionWindow.end) - Number(attentionWindow.start) - listLead)
                : listItemEnter + listItemGap * Math.max(0, lines.length - 1);
              var listGap = lines.length > 1
                ? Math.min(listItemGap, Math.max(listItemEnter, (listBudget - listItemEnter) / (lines.length - 1)))
                : listItemGap;
              tl.set(lines, { opacity: 0, x: -30, scale: 1, color: "var(--bd-ink-muted)" }, layerStart);
              lines.forEach(function(line, lineIndex) {
                var itemAt = layerStart + listLead + lineIndex * listGap;
                if (lineIndex > 0) {
                  tl.to(lines[lineIndex - 1], {
                    opacity: 0.46,
                    scale: 0.98,
                    color: "var(--bd-ink-muted)",
                    duration: listPreviousDim,
                    ease: "power2.out"
                  }, itemAt);
                }
                tl.to(line, {
                  opacity: 1,
                  x: 0,
                  scale: 1,
                  color: "var(--bd-accent-primary)",
                  duration: listItemEnter,
                  ease: "power3.out"
                }, itemAt);
              });
            }

            if (contrastRecipe === "contrast-sequence" && lines.length === 2) {
              structuralLinesOwnEnter = true;
              structuralTitleOwnEnter = true;
              var contrastLayout = layer.dataset.contrastLayout || "left-right";
              var contrastDivider = layer.querySelector(".bd-contrast-divider");
              var contrastConclusion = layer.querySelector(".bd-contrast-conclusion");
              var contrastAccents = layer.querySelectorAll(".bd-contrast-accent");
              var contrastDividerEnter = Math.max(0.1, Number(layer.dataset.contrastDividerEnter || "0.24"));
              var contrastSideEnter = Math.max(0.12, Number(layer.dataset.contrastSideEnter || "0.32"));
              var authoredContrastGap = Math.max(contrastSideEnter, Number(layer.dataset.contrastSideGap || "0.56"));
              var contrastPreviousDim = Math.max(0.12, Number(layer.dataset.contrastPreviousDim || "0.22"));
              var contrastConclusionEnter = Math.max(0.12, Number(layer.dataset.contrastConclusionEnter || "0.26"));
              var contrastLead = 0.14;
              var contrastBudget = attentionWindow && attentionWindow.mode === "primary-motion"
                ? Math.max(contrastSideEnter * 2, Number(attentionWindow.end) - Number(attentionWindow.start) - contrastLead)
                : authoredContrastGap + contrastSideEnter + contrastDividerEnter * 0.45;
              var contrastGap = Math.min(authoredContrastGap, Math.max(contrastSideEnter, contrastBudget - contrastSideEnter - contrastDividerEnter * 0.45));
              var firstSideAt = layerStart + contrastLead + contrastDividerEnter * 0.45;
              var secondSideAt = firstSideAt + contrastGap;
              var conclusionAt = secondSideAt + contrastSideEnter + 0.08;
              var verticalContrast = contrastLayout === "top-bottom";
              tl.set(lines, {
                opacity: 0,
                x: verticalContrast ? 0 : function(lineIndex) { return lineIndex === 0 ? -28 : 28; },
                y: verticalContrast ? function(lineIndex) { return lineIndex === 0 ? -22 : 22; } : 0,
                scale: 0.98
              }, layerStart);
              if (contrastAccents.length) {
                tl.set(contrastAccents, {
                  scaleX: verticalContrast ? 0 : 1,
                  scaleY: verticalContrast ? 1 : 0,
                  transformOrigin: verticalContrast ? "left center" : "center top"
                }, layerStart);
              }
              if (contrastDivider) {
                tl.set(contrastDivider, {
                  scaleX: verticalContrast ? 0 : 1,
                  scaleY: verticalContrast ? 1 : 0,
                  transformOrigin: "center"
                }, layerStart);
                tl.to(contrastDivider, {
                  scaleX: 1,
                  scaleY: 1,
                  duration: contrastDividerEnter,
                  ease: "power2.out"
                }, layerStart + contrastLead);
              }
              if (contrastConclusion) tl.set(contrastConclusion, { opacity: 0, y: 14 }, layerStart);
              tl.to(lines[0], {
                opacity: 1,
                x: 0,
                y: 0,
                scale: 1,
                duration: contrastSideEnter,
                ease: "power3.out"
              }, firstSideAt);
              if (contrastAccents[0]) {
                tl.to(contrastAccents[0], {
                  scaleX: 1,
                  scaleY: 1,
                  duration: contrastSideEnter,
                  ease: "power3.out"
                }, firstSideAt);
              }
              tl.to(lines[0], {
                opacity: 0.58,
                scale: 0.985,
                duration: contrastPreviousDim,
                ease: "power2.out"
              }, secondSideAt);
              if (contrastAccents[0]) {
                tl.to(contrastAccents[0], {
                  scaleX: verticalContrast ? 0.28 : 1,
                  scaleY: verticalContrast ? 1 : 0.28,
                  duration: contrastPreviousDim,
                  ease: "power2.out"
                }, secondSideAt);
              }
              tl.to(lines[1], {
                opacity: 1,
                x: 0,
                y: 0,
                scale: 1,
                duration: contrastSideEnter,
                ease: "power3.out"
              }, secondSideAt);
              if (contrastAccents[1]) {
                tl.to(contrastAccents[1], {
                  scaleX: 1,
                  scaleY: 1,
                  duration: contrastSideEnter,
                  ease: "power3.out"
                }, secondSideAt);
              }
              if (contrastConclusion) {
                tl.to(lines, {
                  opacity: 0.76,
                  scale: 0.99,
                  duration: contrastPreviousDim,
                  ease: "power2.out"
                }, conclusionAt);
                tl.to(contrastConclusion, {
                  opacity: 1,
                  y: 0,
                  duration: contrastConclusionEnter,
                  ease: "power3.out"
                }, conclusionAt);
              }
            }

            if (semanticRecipe && lines.length) {
              structuralLinesOwnEnter = true;
              structuralTitleOwnEnter = true;
              var semanticItems = layer.querySelectorAll("[data-semantic-item]");
              var semanticConnectors = layer.querySelectorAll("[data-semantic-connector]");
              var semanticTitle = layer.querySelector(".bd-semantic-title, .bd-semantic-center, .bd-hierarchy-root");
              var semanticItemEnter = Math.max(0.12, Number(layer.dataset.semanticItemEnter || "0.3"));
              var authoredSemanticGap = Math.max(semanticItemEnter, Number(layer.dataset.semanticItemGap || "0.5"));
              var semanticConnectorEnter = Math.max(0.1, Number(layer.dataset.semanticConnectorEnter || "0.24"));
              var semanticSettle = Math.max(0.1, Number(layer.dataset.semanticSettle || "0.26"));
              var semanticLead = 0.16;
              var semanticBudget = attentionWindow && attentionWindow.mode === "primary-motion"
                ? Math.max(semanticItemEnter, Number(attentionWindow.end) - Number(attentionWindow.start) - semanticLead)
                : semanticItemEnter + authoredSemanticGap * Math.max(0, semanticItems.length - 1) + semanticConnectorEnter;
              var semanticGap = semanticItems.length > 1
                ? Math.min(authoredSemanticGap, Math.max(semanticItemEnter, (semanticBudget - semanticItemEnter) / (semanticItems.length - 1)))
                : authoredSemanticGap;
              var semanticStart = layerStart + semanticLead;
              var authoredSemanticStarts = String(layer.dataset.semanticItemStarts || "")
                .split(",")
                .map(function(value) { return Number(value); });
              var authoredSemanticTitleStart = Number(layer.dataset.semanticTitleStart);
              var semanticItemAt = function(index, fallback) {
                return Number.isFinite(authoredSemanticStarts[index])
                  ? beatStart + authoredSemanticStarts[index]
                  : fallback;
              };
              var semanticTitleAt = Number.isFinite(authoredSemanticTitleStart)
                ? beatStart + authoredSemanticTitleStart
                : semanticStart;
              tl.set(semanticItems, { opacity: 0, y: 16, scale: 0.98 }, layerStart);
              if (semanticConnectors.length) tl.set(semanticConnectors, { opacity: 0, scaleX: 0, scaleY: 0 }, layerStart);
              if (semanticTitle) tl.set(semanticTitle, { opacity: 0, y: 12, scale: 0.98 }, layerStart);

              if (semanticRecipe === "converge-center") {
                tl.set(semanticItems, {
                  opacity: 0,
                  x: function(index) { return index % 2 === 0 ? -28 : 28; },
                  y: function(index) { return index < 2 ? -12 : 12; },
                  scale: 0.96
                }, layerStart);
                semanticItems.forEach(function(item, itemIndex) {
                  var itemAt = semanticItemAt(itemIndex, semanticStart + itemIndex * semanticGap);
                  tl.to(item, { opacity: 1, x: 0, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, itemAt);
                });
                if (semanticConnectors[0]) tl.to(semanticConnectors[0], { opacity: 1, scaleX: 1, scaleY: 1, duration: semanticConnectorEnter, ease: "power2.out" }, Math.max(layerStart, semanticTitleAt - semanticConnectorEnter));
                if (semanticTitle) tl.to(semanticTitle, { opacity: 1, y: 0, scale: 1, duration: semanticSettle, ease: "power3.out" }, semanticTitleAt);
              } else if (semanticRecipe === "diverge-branches" || semanticRecipe === "hierarchy-expand") {
                if (semanticTitle) tl.to(semanticTitle, { opacity: 1, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, semanticTitleAt);
                var firstBranchAt = semanticItemAt(0, semanticStart + semanticItemEnter + semanticConnectorEnter);
                if (semanticConnectors[0]) tl.to(semanticConnectors[0], { opacity: 1, scaleX: 1, scaleY: 1, duration: semanticConnectorEnter, ease: "power2.out" }, Math.max(semanticTitleAt, firstBranchAt - semanticConnectorEnter));
                semanticItems.forEach(function(item, itemIndex) {
                  tl.to(item, { opacity: 1, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, semanticItemAt(itemIndex, semanticStart + semanticItemEnter + semanticConnectorEnter + itemIndex * semanticGap));
                });
              } else if (semanticRecipe === "filter-pass") {
                var filterInputs = layer.querySelectorAll(".bd-filter-input");
                var filterOutput = layer.querySelector(".bd-filter-output");
                if (semanticTitle) tl.to(semanticTitle, { opacity: 1, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, semanticTitleAt);
                filterInputs.forEach(function(item, itemIndex) {
                  tl.to(item, { opacity: 1, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, semanticItemAt(itemIndex, semanticStart + itemIndex * semanticGap));
                });
                var outputAt = semanticItemAt(semanticItems.length - 1, semanticStart + Math.max(0, filterInputs.length - 1) * semanticGap + semanticItemEnter + semanticConnectorEnter);
                var gateAt = Math.max(layerStart, outputAt - semanticConnectorEnter);
                if (semanticConnectors[0]) tl.to(semanticConnectors[0], { opacity: 1, scaleX: 1, scaleY: 1, duration: semanticConnectorEnter, ease: "power2.out" }, gateAt);
                if (filterInputs.length > 1) tl.to(Array.from(filterInputs).slice(0, -1), { opacity: 0.28, scale: 0.96, duration: semanticSettle, ease: "power2.out", stagger: 0 }, gateAt + semanticConnectorEnter * 0.7);
                if (filterOutput) tl.to(filterOutput, { opacity: 1, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, outputAt);
              } else if (semanticRecipe === "turn-reframe") {
                var turnBefore = layer.querySelector(".bd-turn-before");
                var turnAfter = layer.querySelector(".bd-turn-after");
                var turnHinge = layer.querySelector(".bd-turn-hinge");
                var beforeAt = semanticItemAt(0, semanticStart);
                var afterAt = semanticItemAt(1, semanticStart + semanticItemEnter + semanticSettle + semanticConnectorEnter);
                var hingeAt = Math.max(layerStart, afterAt - semanticConnectorEnter);
                if (semanticTitle) tl.to(semanticTitle, { opacity: 1, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, semanticTitleAt);
                if (turnBefore) tl.to(turnBefore, { opacity: 1, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, beforeAt);
                if (turnHinge) tl.to(turnHinge, { opacity: 1, scaleX: 1, scaleY: 1, rotation: 180, duration: semanticConnectorEnter, ease: "power2.inOut" }, hingeAt);
                if (turnBefore) tl.to(turnBefore, { opacity: 0.42, x: -10, scale: 0.97, duration: semanticSettle, ease: "power2.out" }, hingeAt);
                if (turnAfter) tl.to(turnAfter, { opacity: 1, x: 0, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, afterAt);
              } else if (semanticRecipe === "question-hold") {
                var firstQuestionAt = semanticItemAt(0, semanticStart + semanticConnectorEnter);
                if (semanticConnectors[0]) tl.to(semanticConnectors[0], { opacity: 0.24, scaleX: 1, scaleY: 1, duration: semanticConnectorEnter, ease: "power2.out" }, Math.max(layerStart, firstQuestionAt - semanticConnectorEnter));
                if (semanticTitle) tl.to(semanticTitle, { opacity: 1, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, semanticTitleAt);
                semanticItems.forEach(function(item, itemIndex) {
                  tl.to(item, { opacity: 1, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, semanticItemAt(itemIndex, semanticStart + semanticConnectorEnter + itemIndex * semanticGap));
                });
              } else {
                if (semanticTitle) tl.to(semanticTitle, { opacity: 1, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, semanticTitleAt);
                semanticItems.forEach(function(item, itemIndex) {
                  var itemAt = semanticItemAt(itemIndex, semanticStart + itemIndex * semanticGap);
                  if (itemIndex > 0 && semanticRecipe !== "quote-emphasis") {
                    tl.to(semanticItems[itemIndex - 1], { opacity: 0.5, scale: 0.98, duration: semanticSettle, ease: "power2.out" }, itemAt);
                  }
                  tl.to(item, { opacity: 1, y: 0, scale: 1, duration: semanticItemEnter, ease: "power3.out" }, itemAt);
                  if (semanticConnectors[itemIndex]) {
                    tl.to(semanticConnectors[itemIndex], { opacity: 1, scaleX: 1, scaleY: 1, duration: semanticConnectorEnter, ease: "power2.out" }, itemAt + semanticItemEnter * 0.65);
                  }
                });
              }
            }

            // Named library recipes add variety without expanding Schema 1.1:
            // the card keeps a valid base enter, while this branch animates
            // only descendants already owned by the card renderer.
            if (motionRecipe && !["fade-up", "slide-left", "slide-right"].includes(motionRecipe)) {
              structuralLinesOwnEnter = lines.length > 0;
              structuralTitleOwnEnter = Boolean(title);
              var recipeStart = layerStart + Math.max(0.12, layerEnterDuration * 0.42);
              var recipeStagger = Math.max(0.04, Math.min(0.28, Number(layer.dataset.motionRecipeStagger || stagger)));
              var recipeTargets = layer.classList.contains("is-contrast-sequence")
                ? layer.querySelectorAll(".card-line")
                : layer.querySelectorAll(".card-title, .card-line");
              if (motionRecipe === "stamp-pop") {
                var stampTargets = layer.classList.contains("principle")
                  ? layer.querySelectorAll(".card-line")
                  : recipeTargets;
                tl.set(stampTargets, { opacity: 0, y: 14, scale: 0.84, rotation: -2 }, layerStart);
                tl.to(stampTargets, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.38, ease: "back.out(1.55)", stagger: recipeStagger }, recipeStart);
                if (layer.classList.contains("principle") && title) {
                  tl.set(title, { opacity: 0, y: 14, scale: 0.84, rotation: -2 }, layerStart);
                  tl.to(title, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.32, ease: "back.out(1.35)" }, Math.max(recipeStart, layerEnd - 0.56));
                }
              } else if (motionRecipe === "spring-pop") {
                tl.set(recipeTargets, { opacity: 0, y: 18, scale: 0.86 }, layerStart);
                tl.to(recipeTargets, { opacity: 1, y: 0, scale: 1, duration: 0.46, ease: "back.out(1.35)", stagger: recipeStagger }, recipeStart);
              } else if (motionRecipe === "typewriter-reveal") {
                var typeTargets = layer.querySelectorAll(".card-title, .line-text");
                tl.set(typeTargets, { opacity: 0, clipPath: "inset(0 100% 0 0)" }, layerStart);
                tl.to(typeTargets, { opacity: 1, clipPath: "inset(0 0% 0 0)", duration: 0.42, ease: "power2.out", stagger: recipeStagger }, recipeStart);
              } else if (motionRecipe === "marker-sweep") {
                tl.set(recipeTargets, { opacity: 0, x: -22, scaleX: 0.94, transformOrigin: "left center" }, layerStart);
                tl.to(recipeTargets, { opacity: 1, x: 0, scaleX: 1, duration: 0.34, ease: "power3.out", stagger: recipeStagger }, recipeStart);
              } else if (motionRecipe === "cascade-lines") {
                tl.set(recipeTargets, { opacity: 0, y: 24, x: 0, scale: 0.98 }, layerStart);
                tl.to(recipeTargets, { opacity: 1, y: 0, scale: 1, duration: 0.32, ease: "power3.out", stagger: recipeStagger }, recipeStart);
              } else if (motionRecipe === "split-lines") {
                tl.set(recipeTargets, {
                  opacity: 0,
                  x: function(index) { return index % 2 === 0 ? -32 : 32; },
                  y: 0,
                  scale: 0.98
                }, layerStart);
                tl.to(recipeTargets, { opacity: 1, x: 0, scale: 1, duration: 0.36, ease: "power3.out", stagger: recipeStagger }, recipeStart);
              } else if (motionRecipe === "focus-pulse") {
                tl.set(recipeTargets, { opacity: 0.2, scale: 0.97, filter: "blur(4px)" }, layerStart);
                tl.to(recipeTargets, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.42, ease: "power3.out", stagger: recipeStagger }, recipeStart);
                tl.to(recipeTargets, { opacity: 0.82, duration: 0.12, ease: "power2.out" }, recipeStart + 0.42);
                tl.to(recipeTargets, { opacity: 1, duration: 0.18, ease: "power2.inOut" }, recipeStart + 0.54);
              } else if (motionRecipe === "quote-breath") {
                var quoteTargets = layer.classList.contains("quote")
                  ? layer.querySelectorAll(".pc-quote-mark, .card-title")
                  : layer.querySelectorAll(".pc-quote-mark, .card-title, .card-line");
                var quoteLineTargets = layer.classList.contains("quote") ? layer.querySelectorAll(".card-line") : quoteTargets;
                tl.set(quoteTargets, { opacity: 0, y: 8, scale: 0.96 }, layerStart);
                tl.to(quoteTargets, { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: "power2.out", stagger: recipeStagger }, recipeStart);
                if (layer.classList.contains("quote") && quoteLineTargets.length) {
                  tl.set(quoteLineTargets, { opacity: 0, y: 8, scale: 0.96 }, layerStart);
                  tl.to(quoteLineTargets, { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: "power2.out" }, recipeStart);
                }
              } else if (motionRecipe === "flip-in") {
                tl.set(recipeTargets, { opacity: 0, rotationY: -68, transformPerspective: 760, transformOrigin: "center center" }, layerStart);
                tl.to(recipeTargets, { opacity: 1, rotationY: 0, duration: 0.48, ease: "power3.out", stagger: recipeStagger }, recipeStart);
              } else if (motionRecipe === "underline-sweep") {
                tl.set(recipeTargets, { opacity: 0, y: 12 }, layerStart);
                tl.to(recipeTargets, { opacity: 1, y: 0, duration: 0.34, ease: "power3.out", stagger: recipeStagger }, recipeStart);
                if (bar) tl.to(bar, { scaleX: 1, duration: 0.5, ease: "power3.out" }, recipeStart + 0.12);
              } else if (motionRecipe === "stack-deal") {
                tl.set(recipeTargets, {
                  opacity: 0,
                  x: function(index) { return index % 2 === 0 ? -26 : 26; },
                  y: 12,
                  rotation: function(index) { return index % 2 === 0 ? -2 : 2; },
                  scale: 0.96
                }, layerStart);
                tl.to(recipeTargets, { opacity: 1, x: 0, y: 0, rotation: 0, scale: 1, duration: 0.38, ease: "back.out(1.25)", stagger: recipeStagger }, recipeStart);
              } else if (motionRecipe === "word-focus") {
                tl.set(recipeTargets, { opacity: 0.34, y: 6, scale: 0.99 }, layerStart);
                recipeTargets.forEach(function(target, targetIndex) {
                  var focusAt = recipeStart + targetIndex * recipeStagger;
                  tl.to(target, { opacity: 1, y: 0, scale: 1, duration: 0.26, ease: "power3.out" }, focusAt);
                  if (targetIndex > 0) tl.to(recipeTargets[targetIndex - 1], { opacity: 0.58, scale: 0.985, duration: 0.18, ease: "power2.out" }, focusAt);
                });
              }
            }

            // Only animate parts that already belong to the supplied card system.
            // The offsets are deliberately small so the card keeps its print-design character.
            var conceptStrip = layer.querySelector(".pc-concept-strip");
            if (conceptStrip) {
              tl.fromTo(conceptStrip,
                { x: -18 },
                { x: 0, duration: 0.32, ease: "power3.out", immediateRender: false },
                layerStart + 0.06);
            }
            var definitionCorners = layer.querySelectorAll(".pc-definition-corner");
            if (definitionCorners.length) {
              tl.fromTo(definitionCorners,
                { opacity: 0, scale: 0.76 },
                { opacity: 1, scale: 1, duration: 0.28, ease: "power2.out", stagger: 0.025, immediateRender: false },
                layerStart + 0.08);
            }
            var quoteMarks = layer.querySelectorAll(".pc-quote-mark");
            if (quoteMarks.length) {
              tl.fromTo(quoteMarks,
                { opacity: 0, y: function(index) { return index === 0 ? -8 : 8; } },
                { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", stagger: 0.05, immediateRender: false },
                layerStart + 0.08);
            }
            var contrastPanels = layer.querySelectorAll(".pc-contrast-panel");
            if (!contrastRecipe && contrastPanels.length) {
              structuralLinesOwnEnter = true;
              var compactContrast = layer.dataset.cardDensity === "compact";
              tl.fromTo(contrastPanels,
                { opacity: 0, x: compactContrast ? -24 : function(index) { return index === 0 ? -18 : 18; } },
                { opacity: 1, x: 0, duration: 0.34, ease: "power3.out", stagger: compactContrast ? 0.22 : 0, immediateRender: false },
                layerStart + 0.08);
            }
            var evidenceHeader = layer.querySelector(".pc-evidence-header");
            if (evidenceHeader) {
              tl.fromTo(evidenceHeader,
                { y: -10 },
                { y: 0, duration: 0.3, ease: "power3.out", immediateRender: false },
                layerStart + 0.06);
            }
            var warningIcon = layer.querySelector(".pc-warning-icon");
            if (warningIcon) {
              tl.fromTo(warningIcon,
                { opacity: 0, scale: 0.82 },
                { opacity: 1, scale: 1, duration: 0.28, ease: "back.out(1.25)", immediateRender: false },
                layerStart + 0.12);
            }
            var principleCompass = layer.querySelector(".pc-principle-compass");
            if (principleCompass) {
              tl.fromTo(principleCompass,
                { opacity: 0, scale: 0.72, rotation: -38 },
                { opacity: 1, scale: 1, rotation: 0, duration: 0.46, ease: "back.out(1.35)", immediateRender: false },
                layerStart + 0.08);
            }
            var principleRule = layer.querySelector(".pc-principle-rule");
            if (principleRule) {
              tl.fromTo(principleRule,
                { scaleX: 0 },
                { scaleX: 1, duration: 0.38, ease: "power3.out", immediateRender: false },
                layerStart + 0.24);
            }
            var closingRules = layer.querySelectorAll(".pc-closing-rule");
            if (closingRules.length) {
              tl.fromTo(closingRules,
                { scaleX: 0.35 },
                { scaleX: 1, duration: 0.34, ease: "power3.out", stagger: 0.04, immediateRender: false },
                layerStart + 0.08);
            }
            var closingStar = layer.querySelector(".pc-closing-star");
            if (closingStar) {
              tl.fromTo(closingStar,
                { opacity: 0, scale: 0.72, rotation: -12 },
                { opacity: 1, scale: 1, rotation: 0, duration: 0.3, ease: "power2.out", immediateRender: false },
                layerStart + 0.16);
            }

            if (ceremonialFrame) {
              tl.fromTo(
                ceremonialFrame,
                { opacity: 0, scale: 0.94 },
                { opacity: 1, scale: 1, duration: 0.46, ease: "power3.out", immediateRender: false },
                layerStart + 0.08);
            }
            if (ornaments.length) {
              tl.fromTo(
                ornaments,
                { opacity: 0, scale: 0.72, rotation: -8 },
                { opacity: 0.82, scale: 1, rotation: 0, duration: 0.38, ease: "back.out(1.5)", stagger: 0.05, immediateRender: false },
                layerStart + 0.12);
            }
            if (!listRecipe && layerEnter === "rise_lines" && lines.length) {
              tl.fromTo(
                lines,
                { opacity: 0, y: 26 },
                { opacity: 1, y: 0, duration: 0.34, ease: "power3.out", stagger: stagger, immediateRender: false },
                layerStart + 0.18);
            } else if (!listRecipe && layerEnter === "stagger_list" && lines.length) {
              tl.fromTo(
                lines,
                { opacity: 0, x: -30 },
                { opacity: 1, x: 0, duration: 0.3, ease: "back.out(1.4)", stagger: { each: stagger, ease: "power1.in" }, immediateRender: false },
                layerStart + 0.18);
            } else {
              // Shell first (visible empty board), then typography as one group — readable handoff.
              if (title && !structuralTitleOwnEnter) tl.set(title, { opacity: 0, y: 18 }, layerStart);
              if (lines.length && !structuralLinesOwnEnter) tl.set(lines, { opacity: 0, y: 28 }, layerStart);
              if (marks.length) tl.set(marks, { opacity: 0, scale: 0.7 }, layerStart);
              if (title && !structuralTitleOwnEnter) {
                tl.to(title, { opacity: 1, y: 0, duration: 0.32, ease: "power3.out" }, typeInAt);
              }
              if (lines.length && !structuralLinesOwnEnter) {
                tl.to(lines, { opacity: 1, y: 0, duration: 0.42, ease: "power3.out", stagger: 0 }, typeInAt + 0.08);
              }
              if (marks.length) {
                tl.to(marks, { opacity: 1, scale: 1, duration: 0.28, ease: "power3.out", stagger: 0.04 }, typeInAt + 0.1);
              }
            }
          }

          if (attentionWindow && attentionWindow.overlap_resolved) {
            var forcedSettleAt = beatStart + Number(attentionWindow.end);
            tl.set(layer, { opacity: 1, x: 0, y: 0, scale: layerScale }, forcedSettleAt);
            tl.set(layer.querySelectorAll(".card-title, .card-line, .line-mark, [data-card-decoration]"), {
              opacity: 1,
              x: 0,
              y: 0,
              scale: 1,
              rotation: 0
            }, forcedSettleAt);
          }

          if (layerExitDuration > 0) {
            tl.to(layer, { opacity: 0, duration: layerExitDuration, ease: "power2.in" }, layerEnd - layerExitDuration);
            tl.set(layer, { opacity: 0 }, layerEnd);
          }
        });

        if (finalExitDuration > 0) {
          tl.to(clip, { opacity: 0, duration: finalExitDuration, ease: exitEase }, renderEnd - finalExitDuration);
          tl.set(clip, { opacity: 0 }, renderEnd);
        }
      });

      window.__timelines["main"] = tl;`;
}

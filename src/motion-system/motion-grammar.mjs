const DEFAULT_PHASES = Object.freeze({
  enter: { preset: "fade", duration: 0.46, ease: "power3.out", delay: 0.12 },
  hold: { preset: "none", ease: "sine.inOut" },
  emphasis: { preset: "none", at: 0.55, duration: 0.3, ease: "power3.out", intensity: 0 },
  exit: { preset: "none", duration: 0.26, ease: "power2.in" },
  handoff: { preset: "crossfade", duration: 0.34, ease: "power2.inOut" },
});

function copy(value) {
  return JSON.parse(JSON.stringify(value));
}

export function normalizeMotionPlan(motion = {}, visualSystem = {}) {
  const token = visualSystem.tokens?.motion || {};
  const phases = copy(DEFAULT_PHASES);
  phases.enter = {
    ...phases.enter,
    preset: motion.enter || phases.enter.preset,
    duration: Number(motion.enter_duration ?? token.enter_duration ?? phases.enter.duration),
    ease: motion.enter_ease || token.enter_ease || phases.enter.ease,
    ...(motion.phases?.enter || {}),
  };
  phases.hold = {
    ...phases.hold,
    preset: motion.hold || phases.hold.preset,
    ...(motion.phases?.hold || {}),
  };
  phases.emphasis = {
    ...phases.emphasis,
    intensity: Number(motion.intensity ?? token.intensity ?? 0),
    ...(motion.phases?.emphasis || {}),
  };
  phases.exit = {
    ...phases.exit,
    preset: motion.exit || phases.exit.preset,
    duration: Number(motion.exit_duration ?? token.exit_duration ?? phases.exit.duration),
    ease: motion.exit_ease || token.exit_ease || phases.exit.ease,
    ...(motion.phases?.exit || {}),
  };
  phases.handoff = {
    ...phases.handoff,
    duration: Number(token.transition_duration ?? phases.handoff.duration),
    ease: token.move_ease || phases.handoff.ease,
    ...(motion.phases?.handoff || {}),
  };
  return {
    ...motion,
    enter: phases.enter.preset,
    enter_duration: phases.enter.duration,
    hold: phases.hold.preset,
    exit: phases.exit.preset,
    exit_duration: phases.exit.duration,
    intensity: Number(motion.intensity ?? phases.emphasis.intensity),
    phases,
  };
}

export function motionPhase(motion, name) {
  return motion?.phases?.[name] || DEFAULT_PHASES[name];
}

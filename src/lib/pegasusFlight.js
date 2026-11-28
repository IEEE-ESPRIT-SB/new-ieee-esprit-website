// Shared flight state for the hero.
//
// GSAP owns the scroll-driven phase (it already drives the pinned timeline),
// while the three.js figure reads this object on every frame. Keeping the
// value outside React means a scroll tick never re-renders the canvas tree.
const flight = {
  // 0 at the top of the hero, 1 once the dive has passed through the figure.
  progress: 0,
};

export function setFlightProgress(value) {
  flight.progress = value < 0 ? 0 : value > 1 ? 1 : value;
}

export function resetFlight() {
  flight.progress = 0;
}

export default flight;

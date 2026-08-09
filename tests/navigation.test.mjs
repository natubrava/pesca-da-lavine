import assert from 'node:assert/strict';

globalThis.window = {
  addEventListener() {},
  DeviceOrientationEvent: undefined,
  orientation: 0
};
globalThis.screen = { orientation: { angle: 0 } };

const { Navigation, getSteeringTilt } = await import('../src/engine/Navigation.js');

assert.equal(getSteeringTilt(5, 14, 0), 14, 'portrait uses gamma');
assert.equal(getSteeringTilt(14, 5, 90), 14, 'landscape 90 uses beta');
assert.equal(getSteeringTilt(14, 5, 270), -14, 'landscape 270 reverses beta');
assert.equal(getSteeringTilt(-9, 5, -90), 9, 'landscape -90 reverses beta');

const calls = { rows: 0 };
const audio = {
  startEngine() {}, stopEngine() {}, playAnchor() {}, setWaterWashSpeed() {},
  setEngineSpeed() {}, playRowStroke() { calls.rows += 1; }
};
const nav = new Navigation(audio);
nav.toggleRowing();
nav.setTouchSteer(1);
for (let i = 0; i < 30; i++) nav.update(1 / 30);

assert.equal(nav.propulsionMode, 'rowing');
assert.ok(nav.speed > 2, 'rowing starts moving without a throttle button');
assert.ok(nav.heading > 0, 'left touch steering turns left');
assert.ok(calls.rows >= 1, 'rowing produces automatic strokes');

nav.toggleAnchor();
for (let i = 0; i < 30; i++) nav.update(1 / 30);
assert.ok(Math.abs(nav.speed) < 0.05, 'anchor stops the boat');

console.log('Navigation, tilt, automatic rowing and anchor tests passed.');

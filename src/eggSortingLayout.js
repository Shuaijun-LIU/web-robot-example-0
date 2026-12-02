import { repeatPose } from './sceneLayouts.js';

// Isolated MJCF package. No Assembly patches, high-force settings or controllers.
export const EGG_SORTING_LAYOUT = {
  instanceCount: 4,
  yawStepDegrees: 90,
  ringRadius: .78,
  workSurfaceHeight: .1,
  homeJoints: repeatPose([1.570796, -.785398, 0, -2.356194, 0, 1.570796, .785398, 255], 4),
  xmlPatches: [],
  sceneObjects: [],
  camera: { position: [.89, -1.72, 1.76], fov: 41 },
  orbitTarget: [0, 0, .18],
};

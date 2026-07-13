import * as faceapi from 'face-api.js';
let loadPromise: Promise<void> | null = null;
export const loadFaceModels = (): Promise<void> => {
  if (loadPromise) return loadPromise;
  const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
  loadPromise = (async () => {
    try {
      const loadTasks = [];
      if (!faceapi.nets.tinyFaceDetector.isLoaded) loadTasks.push(faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL));
      if (!faceapi.nets.faceLandmark68Net.isLoaded) loadTasks.push(faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL));
      if (!faceapi.nets.faceRecognitionNet.isLoaded) loadTasks.push(faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL));
      if (loadTasks.length > 0) await Promise.all(loadTasks);
    } catch (err) {
      loadPromise = null;
      throw err;
    }
  })();
  return loadPromise;
};

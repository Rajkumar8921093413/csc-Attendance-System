import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

interface FaceAiEngineProps {
  base64Image: string | null;
  onModelsLoaded: () => void;
  onFaceDetected: (descriptor: number[]) => void;
  onFaceNotFound: () => void;
  onError: (error: string) => void;
}

const FaceAiEngine: React.FC<FaceAiEngineProps> = ({
  base64Image,
  onModelsLoaded,
  onFaceDetected,
  onFaceNotFound,
  onError,
}) => {
  const webviewRef = useRef<WebView>(null);
  const [isReady, setIsReady] = useState(false);

  // When a new image is provided, send it to the WebView if models are loaded
  useEffect(() => {
    if (base64Image && isReady && webviewRef.current) {
      // Create the data URL (assuming JPEG format from camera)
      const dataUrl = base64Image.startsWith('data:') 
        ? base64Image 
        : `data:image/jpeg;base64,${base64Image}`;
        
      const script = `window.processImage('${dataUrl}'); true;`;
      webviewRef.current.injectJavaScript(script);
    }
  }, [base64Image, isReady]);

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MODELS_LOADED') {
        setIsReady(true);
        onModelsLoaded();
      } else if (data.type === 'FACE_DETECTED') {
        onFaceDetected(data.descriptor);
      } else if (data.type === 'FACE_NOT_FOUND') {
        onFaceNotFound();
      } else if (data.type === 'ERROR') {
        onError(data.message);
      }
    } catch (e) {
      console.log('WebView message parsing error:', e);
    }
  };

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <script src="https://justadudewhohacks.github.io/face-api.js/face-api.min.js"></script>
    </head>
    <body>
      <script>
        async function loadModels() {
          try {
            const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
            await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
            await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
            await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MODELS_LOADED' }));
          } catch(e) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: 'Failed to load models: ' + e.message }));
          }
        }

        // Delay slightly to ensure RN bridge is ready
        setTimeout(loadModels, 500);

        window.processImage = async (base64) => {
          try {
            const img = new Image();
            img.src = base64;
            img.onload = async () => {
              try {
                const detection = await faceapi.detectSingleFace(img).withFaceLandmarks().withFaceDescriptor();
                if (detection) {
                  window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'FACE_DETECTED',
                    descriptor: Array.from(detection.descriptor)
                  }));
                } else {
                  window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'FACE_NOT_FOUND' }));
                }
              } catch(e) {
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: 'Detection error: ' + e.message }));
              }
            };
            img.onerror = () => {
               window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: 'Image load failed' }));
            };
          } catch(e) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: e.message }));
          }
        };
      </script>
    </body>
    </html>
  `;

  return (
    <View style={styles.hiddenContainer} pointerEvents="none">
      <WebView
        ref={webviewRef}
        originWhitelist={['*']}
        source={{ html: htmlContent, baseUrl: 'https://justadudewhohacks.github.io' }}
        onMessage={handleMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        style={{ width: 0, height: 0, opacity: 0 }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  hiddenContainer: {
    position: 'absolute',
    width: 0,
    height: 0,
    opacity: 0,
    overflow: 'hidden'
  }
});

export default FaceAiEngine;

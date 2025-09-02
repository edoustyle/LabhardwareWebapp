import React, { useRef, useState, useEffect } from 'react';
import { IonButton, IonImg, IonModal, IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonIcon } from '@ionic/react';
import { closeOutline } from 'ionicons/icons';
import './Camera.css';

const CameraComponent: React.FC<{ onCapture: (imageUrl: string) => void; onClose: () => void }> 
= ({ onCapture, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null); // Referência para o elemento de vídeo
  const canvasRef = useRef<HTMLCanvasElement>(null); // Referência para o elemento de canvas
  const [capturedImage, setCapturedImage] = useState<string | null>(null); // Estado para armazenar a foto capturada

  // Inicia a webcam automaticamente quando o modal é aberto
  useEffect(() => {
    const startWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream; // Exibe a webcam no elemento de vídeo
        }
      } catch (error) {
        console.error('Erro ao acessar a webcam:', error);
      }
    };

    startWebcam(); // Inicia a webcam quando o componente é montado

    // Para a webcam quando o componente é desmontado
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop()); // Para todas as tracks da webcam
      }
    };
  }, []); // Executa apenas uma vez, quando o componente é montado


  // Captura a foto
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      // Define o tamanho do canvas igual ao do vídeo
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Desenha o frame atual do vídeo no canvas
      context?.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Converte a imagem do canvas para uma URL de dados (base64)
      const imageUrl = canvas.toDataURL('image/png');
      onCapture(imageUrl); // Passa a foto capturada para a página
      setCapturedImage(imageUrl);
    }
  };

  return (
    <IonModal isOpen={true} onDidDismiss={onClose} className="custom-modal">
        <IonHeader>
            <IonToolbar>
            <IonTitle>Tirar Foto</IonTitle>
            <IonButtons slot="end">
                <IonButton onClick={onClose}>
                <IonIcon icon={closeOutline} />
                </IonButton>
            </IonButtons>
            </IonToolbar>
        </IonHeader>
        <IonContent>
            <div className='modal-content'>
                {/* Exibe a webcam em tempo real */}
                <h2>Camera:</h2>
                <video ref={videoRef} autoPlay playsInline className="camera-video"></video>
                {/* Botão para capturar a foto */}
                <IonButton className="custom-button-tirar-foto"  onClick={capturePhoto}>Tirar Foto</IonButton>
            </div>
            {/* Exibe a foto capturada */}
            {capturedImage && (
                <div className='modal-content'>
                    <h2>Foto Capturada:</h2>
                    <IonImg src={capturedImage} className='camera-video' />
                </div>
            )}

            {/* Canvas oculto para capturar a foto */}
            <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
        </IonContent>
    </IonModal>
  );
};

export default CameraComponent;
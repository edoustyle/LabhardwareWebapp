import React, { useState } from "react";
import { IonPage, IonContent, IonInput, IonLabel, 
  IonButton, IonGrid, IonRow, IonCol} from "@ionic/react";
import axios from 'axios';
import './ForgotPassword.css'

const ForgotPassword: React.FC = () => {
  const [identifier, setIdentifier] = useState<string>("");

  const handleSend = async () => {
    // Faz a requisição para verificar o email ou celular
    try {
      const response = await axios.post("/api/esqueci-senha", {
        identifier,
      });
      if (response.data.status === "success") {
        alert("Instruções enviadas para redefinir sua senha!");
      } else {
        alert("Email ou número de celular não encontrado.");
      }
    } catch (error: any) {
      alert(error.response?.data?.message || "Erro ao enviar a solicitação.");
    }
  };

  return (
    <IonPage>
      <IonContent className="forgot-password-content">
        <div className="rounded-box">
          <IonGrid  className="custom-grid">
            <IonRow>
              <IonCol>
                <h2>Recuperar Senha</h2>
                <p>Digite seu e-mail para continuar.</p>
                <IonLabel position="fixed">Email</IonLabel>
                <IonInput
                  value={identifier}
                  onIonChange={(e) => setIdentifier(e.detail.value!)}
                  type="text"
                  placeholder="Digite seu email"
                />
              </IonCol>
            </IonRow>
            <IonRow>
              <IonCol>
                <IonButton className="forgot-password-button" expand="block" onClick={handleSend}>
                  Enviar
                </IonButton>
              </IonCol>
            </IonRow>
          </IonGrid>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default ForgotPassword;
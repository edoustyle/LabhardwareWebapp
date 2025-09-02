import React, { useState } from "react";
import { IonPage, IonContent, IonInput, IonLabel,
  IonButton, IonGrid, IonRow, IonCol } from "@ionic/react";
import axios from "axios";
import './ResetPassword.css'

const ResetPassword: React.FC = () => {
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");

  const handleReset = async () => {
    if (newPassword !== confirmPassword) {
      alert("As senhas não coincidem.");
      return;
    }

    // Captura o token da URL
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token'); // Supondo que a URL seja algo como /reset-password?token=SEU_TOKEN
    if (!token) {
        alert("Token inválido ou ausente.");
        return;
    }

    try {
      const response = await axios.post("/api/redefinir-senha", {
        token,
        novaSenha: newPassword,
        confirmarSenha: confirmPassword,
      });
      if (response.data.status === "success") {
        alert("Senha redefinida com sucesso!");
        window.location.href = "/login";
      } else {
        alert("Erro ao redefinir senha.");
      }
    } catch (error: any) {
      alert(error.response?.data?.message || "Erro ao redefinir senha.");
    }
  };

  return (
    <IonPage>
      <IonContent className="reset-password-content">
        <div className="rounded-box">
            <IonGrid className="custom-grid">
                <IonRow>
                    <IonCol>
                        <h2>Redefinir Senha</h2>
                        <IonLabel position="fixed">Nova Senha</IonLabel>
                        <IonInput
                            value={newPassword}
                            onIonChange={(e) => setNewPassword(e.detail.value!)}
                            type="password"
                            placeholder="Digite sua nova senha"
                        />
                    </IonCol>
                </IonRow>
                <IonRow>
                    <IonCol>
                        <IonLabel position="fixed">Confirme a Nova Senha</IonLabel>
                            <IonInput
                                value={confirmPassword}
                                onIonChange={(e) => setConfirmPassword(e.detail.value!)}
                                type="password"
                                placeholder="Confirme sua nova senha"
                            />
                    </IonCol>
                </IonRow>
                <IonRow>
                    <IonCol>
                        <IonButton className="reset-password-button" expand="block" onClick={handleReset}>
                            Redefinir Senha
                        </IonButton>
                    </IonCol>
                </IonRow>
            </IonGrid>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default ResetPassword;

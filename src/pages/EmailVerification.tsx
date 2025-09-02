import { IonContent, IonPage, IonHeader, IonToolbar, IonTitle, 
    IonSpinner, IonText, IonButton, IonRow, IonIcon } from '@ionic/react';
import { useParams, useHistory } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { checkmarkCircle, closeCircle } from 'ionicons/icons';
import './EmailVerification.css';

const EmailVerificationPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const history = useHistory();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const verifyEmail = async () => {
    try {
      const response = await fetch(`/api/verificar-email/${token}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erro na verificação');
      }

      setStatus('success');
      // Redireciona após 3 segundos
      setTimeout(() => {
        history.push('/login');
      }, 3000);
    } catch (error) {
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Erro desconhecido');
    }
    };

    verifyEmail();
  }, [token, history]);

  return (
  <IonPage>
  <IonHeader>
    <IonToolbar>
      <IonTitle>Verificação de Email</IonTitle>
    </IonToolbar>
  </IonHeader>
  <IonContent className="ion-padding email-verification-content">
      <IonRow className='no-meio'>
      <div className="verification-container">
      {status === 'verifying' && (
        <div className="verifying-state">
          <IonSpinner name="crescent" className="verification-spinner" />
          <IonText>
            <h2>Verificando seu email...</h2>
            <p>Por favor, aguarde enquanto validamos seu endereço de email.</p>
          </IonText>
        </div>
      )}

      {status === 'success' && (
        <div className="success-state">
          <IonIcon icon={checkmarkCircle} className="success-icon" />
          <IonText>
            <h2>Email verificado com sucesso!</h2>
            <p>Você será redirecionado para a página de login.</p>
          </IonText>
        </div>
      )}

      {status === 'error' && (
        <div className="error-state">
          <IonIcon icon={closeCircle} className="error-icon" />
          <IonText>
            <h2>Erro na verificação</h2>
            <p>{errorMessage}</p>
          </IonText>
          <IonButton 
            expand="block" 
            onClick={() => history.push('/login')}
            className="error-button"
          >
            Voltar para o login
          </IonButton>
        </div>
      )}
    </div>
    </IonRow>
  </IonContent>
  </IonPage>
  );
};

export default EmailVerificationPage;
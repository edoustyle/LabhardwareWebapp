import React, { useState, useRef } from 'react';
import { 
  IonPage, IonContent, IonInput, IonLabel, IonButton, 
  IonGrid, IonRow, IonCol, IonText, IonAlert 
} from '@ionic/react';
import './Login.css';
import Logo from "../images/Logo_Lab.png";
import axios from 'axios';
import "font-awesome/css/font-awesome.min.css";
import { jwtDecode } from 'jwt-decode';

const Login: React.FC = () => {
  const [mat_cel, setMat_cel] = useState<string>('');
  const [senha, setSenha] = useState<string>('');
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<'success' | 'error' | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const senhaRef = useRef<HTMLIonInputElement>(null);

  // Função para detectar tentativas de injeção
  const hasInjection = (input: string): boolean => {
    if (!input) return false;
    
    // Padrões maliciosos comuns
    const patterns = [
      /<script.*?>.*?<\/script>/gi, // Tags de script
      /javascript:/gi, // Protocolo javascript:
      /onerror=|onload=|onclick=/gi, // Event handlers
      /['";\\]/gi, // Caracteres especiais perigosos
      /OR '1'='1/gi, // SQL Injection básico
      /UNION SELECT/gi, // SQL Injection UNION
      /DROP TABLE|INSERT INTO|DELETE FROM/gi, // Comandos SQL
      /\.\.\/|\.\.\\/gi, // Tentativa de path traversal
    ];
    
    // Verificar se há correspondência com padrões maliciosos
    return patterns.some(pattern => pattern.test(input));
  };

  // Função para sanitizar entrada
  const sanitizeInput = (input: string): string => {
    if (!input) return '';
    
    return input
      .replace(/<script.*?>.*?<\/script>/gi, '')
      .replace(/<.*?>/g, '')
      .replace(/javascript:/gi, '')
      .replace(/onerror=|onload=|onclick=/gi, '')
      .replace(/['";\\]/g, '');
  };

  // Validar todos os campos antes do envio
  const validateAllFields = (): boolean => {
    // Verificar injeção de código em todos os campos
    if (hasInjection(mat_cel) || hasInjection(senha)) {
      setAlertMessage('Foram detectados caracteres ou padrões maliciosos em seus dados. Por favor, revise as informações.');
      setShowAlert(true);
      return false;
    }

    return true;
  };

  const handleLogin = async (currentPassword?: string) => {

    const passwordToUse = currentPassword || senha;

    // Validar todos os campos antes do envio
    if (!validateAllFields()) {
      return;
    }

    try {
      // Sanitizar os dados antes de enviar
      const sanitizedData = {
        mat_cel: sanitizeInput(mat_cel),
        senha: sanitizeInput(passwordToUse),
      };

      const response = await axios.post('/api/login', sanitizedData);
  
      if (response.data.status === 'success') {
        const { token, email_verificado } = response.data;
        if (email_verificado === 0) {
          setMessageType('error');
          setMessage('Seu e-mail ainda não foi verificado. Verifique sua caixa de entrada.');
          return;
        }

        // Armazena o token no localStorage
        localStorage.setItem('token', token);
  
        // Decodifica o token para obter o tipo de usuário
        const decodedToken: any = jwtDecode(token);
        const userType = decodedToken.tipo_usuario;
  
        setMessageType('success');
        setMessage('Login realizado com sucesso! Redirecionando...');
  
        // Redireciona com base no tipo de usuário
        setTimeout(() => {
          if (userType === 'admin') {
            window.location.href = '/adminpage';
          } else {
            window.location.href = '/homepage';
          }
        }, 1000);
      } else {
        setMessageType('error');
        setMessage(response.data.message || 'Erro desconhecido.');
      }
    } catch (error: any) {
      setMessageType('error');
      setMessage(error.response?.data?.message || 'Usuário ou senha incorretos.');
    }
  };

  return (
    <IonPage>
      <IonContent className="login-content">
        <div className="rounded-box">
          <IonGrid className="custom-grid">
            <IonRow>
              <IonCol size="12" className="header">
                <div className="logo-container">
                  <img src={Logo} alt="Logo" className="logo" />
                  <h1>Laboratório de Hardware</h1>
                </div>
                <p>Faça login para continuar</p>
              </IonCol>
            </IonRow>

            {/* Mensagem de erro ou sucesso */}
            {message && (
              <IonRow>
                <IonCol>
                  <IonText color={messageType === 'success' ? 'success' : 'danger'}>
                    <p className="message-text">{message}</p>
                  </IonText>
                </IonCol>
              </IonRow>
            )}

            <IonRow>
              <IonCol>
                <IonLabel position="fixed">Login</IonLabel>
                <IonInput
                  value={mat_cel}
                  onIonChange={(e) => {
                    const value = e.detail.value || "";
                    setMat_cel(value);
                  }}
                  type="text"
                  placeholder="Digite sua matrícula ou seu email"
                />
              </IonCol>
            </IonRow>

            <IonRow>
              <IonCol>
                <IonLabel position="fixed">Senha</IonLabel>
                <div style={{ position: "relative" }}>
                  <IonInput
                    ref={senhaRef}
                    onIonChange={(e) => {
                      const value = e.detail.value || "";
                      setSenha(value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const currentPassword = e.currentTarget.value as string;
                        handleLogin(currentPassword || undefined);
                      }
                    }}
                    type={showPassword ? "text" : "password"}
                    placeholder="Digite sua senha"
                    style={{ paddingRight: "30px" }}
                  />
                  <i
                    className={`fa ${showPassword ? "fa-eye-slash" : "fa-eye"}`}
                    aria-hidden="true"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: "absolute",
                      top: "50%",
                      right: "10px",
                      transform: "translateY(-50%)",
                      cursor: "pointer",
                      color: '#000',
                      zIndex: 10,
                    }}
                  ></i>
                </div>
              </IonCol>
            </IonRow>
            
            <IonRow>
              <IonCol>
                <IonButton className='login-button' expand="block" fill="solid" 
                  onClick={() => {
                    const currentPassword = senhaRef.current?.value as string;
                    handleLogin(currentPassword);
                  }}>
                  Entrar
                </IonButton>
              </IonCol>
            </IonRow>

            <IonRow>
              <IonCol className="forgot-password-container">
                <IonText
                  onClick={() => (window.location.href = "/forgot-password")}
                  className="forgot-password"
                >
                  Esqueci minha senha
                </IonText>
              </IonCol>

              <IonCol className="nao-tenho-conta-container">
                <IonText
                  onClick={() => (window.location.href = "/cadastro")}
                  className="nao-tenho-conta"
                >
                  Não tenho conta
                </IonText>
              </IonCol>
            </IonRow>

          </IonGrid>
        </div>

        <IonAlert
          isOpen={showAlert}
          onDidDismiss={() => setShowAlert(false)}
          header={'Tentativa de Injeção Detectada'}
          message={alertMessage}
          buttons={['OK']}
          cssClass='danger-alert'
        />
      </IonContent>
    </IonPage>
  );
};

export default Login;
import React, { useState } from 'react';
import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  IonItem,
  IonLabel,
  IonInput,
  IonTextarea,
  IonButton,
  IonAlert,
  IonList,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle
} from '@ionic/react';

const FieldValidation: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertHeader, setAlertHeader] = useState('');
  const [isSafe, setIsSafe] = useState(true);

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

  // Validar formulário
  const validateForm = () => {
    // Verificar se há tentativa de injeção
    if (hasInjection(name) || hasInjection(email) || hasInjection(message)) {
      setAlertHeader('Tentativa de Injeção Detectada');
      setAlertMessage('Foram detectados caracteres ou padrões maliciosos em seus dados. Por favor, revise as informações.');
      setIsSafe(false);
      setShowAlert(true);
      return;
    }
    
    // Sanitizar os dados
    const sanitizedName = sanitizeInput(name);
    const sanitizedEmail = sanitizeInput(email);
    const sanitizedMessage = sanitizeInput(message);
    
    // Exibir sucesso
    setAlertHeader('Dados Validados com Sucesso');
    setAlertMessage(`Nome: ${sanitizedName}\nE-mail: ${sanitizedEmail}\nMensagem: ${sanitizedMessage}`);
    setIsSafe(true);
    setShowAlert(true);
    
    // Aqui você enviaria os dados sanitizados para o servidor
  };

  // Testar com dados maliciosos
  const testWithMaliciousData = () => {
    setName('<script>alert("XSS")</script>');
    setEmail('test@example.com"); DROP TABLE users; --');
    setMessage('Hello <img src=x onerror=alert("XSS")>');
  };

  // Testar com dados seguros
  const testWithSafeData = () => {
    setName('João Silva');
    setEmail('joao.silva@example.com');
    setMessage('Gostaria de mais informações sobre seus produtos.');
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Validação de Campos</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <div className="validation-container">
          <IonCard>
            <IonCardHeader>
              <IonCardTitle>Validação de Entrada de Dados</IonCardTitle>
            </IonCardHeader>
            <IonCardContent>
              <p>Este formulário demonstra a validação contra injeção de código.</p>
            </IonCardContent>
          </IonCard>

          <IonList>
            <IonItem>
              <IonLabel position="stacked">Nome</IonLabel>
              <IonInput
                value={name}
                placeholder="Digite seu nome"
                onIonInput={(e) => setName(e.detail.value!)}
              />
            </IonItem>

            <IonItem>
              <IonLabel position="stacked">E-mail</IonLabel>
              <IonInput
                type="email"
                value={email}
                placeholder="Digite seu e-mail"
                onIonInput={(e) => setEmail(e.detail.value!)}
              />
            </IonItem>

            <IonItem>
              <IonLabel position="stacked">Mensagem</IonLabel>
              <IonTextarea
                rows={4}
                value={message}
                placeholder="Digite sua mensagem"
                onIonInput={(e) => setMessage(e.detail.value!)}
              />
            </IonItem>
          </IonList>

          <div className="ion-padding">
            <IonButton expand="block" onClick={validateForm}>
              Validar e Enviar
            </IonButton>

            <IonButton expand="block" color="medium" onClick={testWithSafeData}>
              Testar com Dados Seguros
            </IonButton>

            <IonButton expand="block" color="warning" onClick={testWithMaliciousData}>
              Testar com Dados Maliciosos
            </IonButton>
          </div>

          <IonCard>
            <IonCardHeader>
              <IonCardTitle>Métodos de Proteção</IonCardTitle>
            </IonCardHeader>
            <IonCardContent>
              <ul>
                <li>Validação no front-end e back-end</li>
                <li>Escape de caracteres especiais</li>
                <li>Uso de parâmetros preparados em consultas SQL</li>
                <li>Limitação de comprimento dos campos</li>
                <li>Sanitização de entradas (remoção de tags HTML/JS)</li>
              </ul>
            </IonCardContent>
          </IonCard>

          <IonAlert
            isOpen={showAlert}
            onDidDismiss={() => setShowAlert(false)}
            header={alertHeader}
            message={alertMessage}
            buttons={['OK']}
            cssClass={isSafe ? 'safe-alert' : 'danger-alert'}
          />
        </div>
      </IonContent>
    </IonPage>
  );
};

export default FieldValidation;
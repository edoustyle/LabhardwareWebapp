import React, { useState } from 'react';
import {
  IonPage, IonContent, IonInput, IonLabel, IonButton,
  IonGrid, IonRow, IonCol, IonText, IonAlert
} from '@ionic/react';
import './Cadastro.css';
import Logo from "../images/Logo_Lab.png";
import axios from 'axios';
import ReactInputMask from 'react-input-mask';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const Cadastro: React.FC = () => {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [celular, setCelular] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [matricula, setMatricula] = useState('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [senhaForca, setSenhaForca] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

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

  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const isValidCelular = (celular: string) => {
    const celularRegex = /^\(?\d{2}\)?\s?\d{5}-?\d{4}$/;
    return celularRegex.test(celular);
  };

  // Função para avaliar a força da senha
  const getPasswordStrength = (senha: string) => {
    if (senha.length < 6) return 'Fraca';
    const regexUpper = /[A-Z]/;
    const regexLower = /[a-z]/;
    const regexNumber = /\d/;
    const regexSpecial = /[!@#$%^&*(),.?":{}|<>]/;

    if (regexUpper.test(senha) && regexLower.test(senha) && regexNumber.test(senha) && regexSpecial.test(senha)) {
      return 'Forte';
    } else if (regexUpper.test(senha) && regexLower.test(senha) && regexNumber.test(senha)) {
      return 'Media';
    } else {
      return 'Fraca';
    }
  };

  // Validar todos os campos antes do envio
  const validateAllFields = () => {
    const newErrors: { [key: string]: string } = {};
    let hasInjectionAttempt = false;

    // Verificar injeção de código em todos os campos
    if (hasInjection(nome)) {
      newErrors.nome = 'Caracteres inválidos detectados no nome';
      hasInjectionAttempt = true;
    }

    if (hasInjection(email)) {
      newErrors.email = 'Caracteres inválidos detectados no email';
      hasInjectionAttempt = true;
    }

    if (hasInjection(celular)) {
      newErrors.celular = 'Caracteres inválidos detectados no celular';
      hasInjectionAttempt = true;
    }

    if (hasInjection(matricula)) {
      newErrors.matricula = 'Caracteres inválidos detectados na matrícula';
      hasInjectionAttempt = true;
    }

    if (hasInjection(senha)) {
      newErrors.senha = 'Caracteres inválidos detectados na senha';
      hasInjectionAttempt = true;
    }

    // Validações regulares
    if (!nome.trim()) {
      newErrors.nome = 'Nome é obrigatório';
    }

    if (!email.trim()) {
      newErrors.email = 'Email é obrigatório';
    } else if (!isValidEmail(email)) {
      newErrors.email = 'Insira um email válido!';
    }

    if (!celular.trim()) {
      newErrors.celular = 'Celular é obrigatório';
    } else if (!isValidCelular(celular)) {
      newErrors.celular = 'Insira um número de celular válido!';
    }

    if (!matricula.trim()) {
      newErrors.matricula = 'Matrícula é obrigatória';
    }

    if (!senha.trim()) {
      newErrors.senha = 'Senha é obrigatória';
    } else if (senha.length < 6) {
      newErrors.senha = 'Senha deve ter pelo menos 6 caracteres';
    }

    if (senha !== confirmarSenha) {
      newErrors.confirmarSenha = 'As senhas não coincidem!';
    }

    setErrors(newErrors);

    // Se houver tentativa de injeção, mostrar alerta
    if (hasInjectionAttempt) {
      setAlertMessage('Foram detectados caracteres ou padrões maliciosos em seus dados. Por favor, revise as informações.');
      setShowAlert(true);
    }

    return Object.keys(newErrors).length === 0;
  };

  const handleCadastro = async () => {
    // Limpa os erros anteriores
    setErrors({});

    // Validar todos os campos
    if (!validateAllFields()) {
      return;
    }

    try {
      // Sanitizar os dados antes de enviar
      const sanitizedData = {
        nome: sanitizeInput(nome),
        email: sanitizeInput(email),
        celular: sanitizeInput(celular),
        senha: sanitizeInput(senha),
        matricula: sanitizeInput(matricula),
      };

      const response = await axios.post('/api/cadastro', sanitizedData);

      // Mostra o alerta de sucesso
      toast.success('Cadastro realizado! Verifique seu e-mail para confirmar.', {
        position: 'top-center',
      });
      console.log('Cadastro bem-sucedido:', response.data);

      // Redireciona com base no tipo de usuário
      setTimeout(() => {
        window.location.href = '/login';
      }, 1500);

    } catch (error: any) {
      // Processa os erros retornados pelo backend
      if (error.response && error.response.data && error.response.data.errors) {
        const backendErrors: { [key: string]: string } = {};
        error.response.data.errors.forEach((err: { field: string; message: string }) => {
          backendErrors[err.field] = err.message;
        });
        setErrors(backendErrors);
      } else {
        console.error('Erro inesperado:', error);
        console.error('Detalhes do erro:', error.response || error);
        
        // Mostra o alerta de erro
        toast.error('Erro ao realizar o cadastro. Tente novamente.', {
          position: 'top-center',
        });
      }
    }
  };

  return (
    <IonPage>
      <IonContent className="cadastro-content">
        <div className="rounded-box">
          <IonGrid className="custom-grid">
            <IonRow>
              <IonCol size="12" className="header">
                <div className="logo-container">
                  <img src={Logo} alt="Logo" className="logo" />
                  <h1>Laboratório de Hardware</h1>
                </div>
                <p>Crie um cadastro</p>
              </IonCol>
              <ToastContainer />
            </IonRow>

            <IonRow>
              <IonCol>
                <IonLabel position="fixed">Usuário</IonLabel>
                <IonInput
                  value={nome}
                  onIonChange={(e) => {
                    const value = e.detail.value || "";
                    setNome(value);
                    
                    // Limpar erro ao digitar
                    if (errors.nome) {
                      setErrors(prev => {
                        const { nome, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                  type="text"
                  placeholder="Digite um nome de usuário válido"
                />
                {errors.nome && <IonText color="danger">{errors.nome}</IonText>}
              </IonCol>
            </IonRow>

            <IonRow>
              <IonCol>
                <IonLabel position="fixed">Email</IonLabel>
                <IonInput
                  value={email}
                  onIonChange={(e) => {
                    const value = e.detail.value || "";
                    setEmail(value);

                    // Validação de email ao digitar
                    if (!isValidEmail(value)) {
                      setErrors((prev) => ({
                        ...prev,
                        email: "Insira um email válido!",
                      }));
                    } else {
                      setErrors((prev) => {
                        const { email, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                  type="email"
                  placeholder="Digite um email válido"
                />
                {errors.email && <IonText color="danger">{errors.email}</IonText>}
              </IonCol>
            </IonRow>

            <IonRow>
              <IonCol>
                <IonLabel position="fixed">Celular</IonLabel>
                <div>
                  <ReactInputMask
                    className="react-input-mask"
                    mask="(99) 99999-9999"
                    value={celular}
                    onChange={(e) => {
                      const value = e.target.value;
                      setCelular(value);

                      // Validação de celular ao digitar
                      if (!isValidCelular(value)) {
                        setErrors((prev) => ({
                          ...prev,
                          celular: "Insira um número de celular válido!",
                        }));
                      } else {
                        setErrors((prev) => {
                          const { celular, ...rest } = prev;
                          return rest;
                        });
                      }
                    }}
                    placeholder="Digite o seu número de celular"
                  />
                  {errors.celular && <IonText color="danger">{errors.celular}</IonText>}
                </div>
              </IonCol>
            </IonRow>

            <IonRow>
              <IonCol>
                <IonLabel position="fixed">Matrícula</IonLabel>
                <IonInput
                  value={matricula}
                  onIonChange={(e) => {
                    const value = e.detail.value || "";
                    setMatricula(value);
                    
                    // Limpar erro ao digitar
                    if (errors.matricula) {
                      setErrors(prev => {
                        const { matricula, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                  type="text"
                  placeholder="Digite o seu número de matrícula"
                />
                {errors.matricula && <IonText color="danger">{errors.matricula}</IonText>}
              </IonCol>
            </IonRow>

            <IonRow>
              <IonCol>
                <IonLabel position="fixed">Senha</IonLabel>
                <div style={{ position: "relative" }}>
                  <IonInput
                    value={senha}
                    onIonChange={(e) => {
                      const newSenha = e.detail.value!;
                      setSenha(newSenha);
                      setSenhaForca(getPasswordStrength(newSenha));
                      
                      // Limpar erro ao digitar
                      if (errors.senha) {
                        setErrors(prev => {
                          const { senha, ...rest } = prev;
                          return rest;
                        });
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
                      right: "12px",
                      transform: "translateY(-50%)",
                      cursor: "pointer",
                      color: '#000',
                      zIndex: 10,
                    }}
                  />
                </div>
                {errors.senha && <IonText color="danger">{errors.senha}</IonText>}
                {senhaForca && (
                  <span className={`senha-forca ${senhaForca.toLowerCase()}`}>
                    Força da senha: {senhaForca}
                  </span>
                )}
              </IonCol>
            </IonRow>

            <IonRow>
              <IonCol>
                <IonLabel position="fixed">Confirmar Senha</IonLabel>
                <IonInput
                  value={confirmarSenha}
                  onIonChange={(e) => {
                    const value = e.detail.value || "";
                    setConfirmarSenha(value);
                    
                    // Limpar erro ao digitar
                    if (errors.confirmarSenha) {
                      setErrors(prev => {
                        const { confirmarSenha, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                  type={showPassword ? "text" : "password"}
                  placeholder="Digite sua senha novamente"
                />
                {errors.confirmarSenha && <IonText color="danger">{errors.confirmarSenha}</IonText>}
              </IonCol>
            </IonRow>

            <IonRow>
              <IonCol>
                <IonButton className='cadastro-button' expand="block" fill="solid" onClick={handleCadastro}>
                  Cadastrar
                </IonButton>
                <IonButton className='ja-tenho-conta-button' expand="block" fill="clear" routerLink="/login">
                  Já tenho conta
                </IonButton>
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

export default Cadastro;
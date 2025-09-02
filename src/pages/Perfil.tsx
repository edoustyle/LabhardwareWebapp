import { IonButtons, IonRow, IonCol, IonImg, IonContent, 
  IonToast, IonNote, IonHeader, IonMenuButton, IonItem, IonLabel, IonText, 
  IonInput, IonTitle, IonToolbar, IonIcon, IonButton, IonSplitPane, IonCard,
  IonAlert
} from '@ionic/react';
import { useParams } from 'react-router';
import { chevronUpOutline, chevronDownOutline,
  cameraOutline, imageOutline, pencilOutline, 
  checkmarkOutline, closeOutline } from 'ionicons/icons';
import './Perfil.css';
import Menu from '../components/Menu';
import LogoutButton from '../components/LogoutButton';
import NotificationIcon from '../components/NotificationIcon';
import CartButton from '../components/CardButton';
import SaldoIcon from '../components/SaldoIcon';
import BlockedStatus from '../components/BlockedStatus';
import TaxaStatus from '../components/TaxaStatus';
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import InputMask from 'react-input-mask';

const Perfil: React.FC = () => {
  const { name } = useParams<{ name: string; }>();
  const [userData, setUserData] = useState({
    nome: '',
    celular: '',
    email: '',
    matricula: '',
  });
  const [editMode, setEditMode] = useState<{ [key: string]: boolean }>({
    celular: false,
    email: false,
  });
  const [tempData, setTempData] = useState<{ [key: string]: string }>({});
  const [creditValue, setCreditValue] = useState('');
  const [showPix, setShowPix] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState(false);
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastColor, setToastColor] = useState<'success' | 'danger'>('success');
  const [user_foto, setUserFoto] = useState<string>('');
  const [user_id, setUserId] = useState<string>('');
  const [showOptions, setShowOptions] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showPasswordAT, setShowPasswordAT] = useState(false);
  const [showPasswordNV, setShowPasswordNV] = useState(false);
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

  // Validar campos antes do envio
  const validateFields = (fields: { [key: string]: string }): boolean => {
    for (const [field, value] of Object.entries(fields)) {
      if (hasInjection(value)) {
        setAlertMessage(`Foram detectados caracteres ou padrões maliciosos no campo ${field}. Por favor, revise as informações.`);
        setShowAlert(true);
        return false;
      }
    }
    return true;
  };

    // Função para lidar com o clique na imagem
  const handleImageClick = () => {
    setShowOptions(true); // Mostra os botões de opções
  };

  // Função para lidar com o clique no botão "Cancelar" (foto)
  const handleCancelFoto = () => {
    setShowOptions(false); // Esconde os botões de opções
  };

  // Função para abrir o seletor de arquivo
  const handleFileSelect = () => {
    fileInputRef.current?.click(); // Aciona o input de arquivo
  };

  useEffect(() => {
    if (newPassword && confirmPassword && newPassword !== confirmPassword) {
      setPasswordMismatch(true);
    } else {
      setPasswordMismatch(false);
    }
  }, [newPassword, confirmPassword]);

  const handleChangePassword = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    // Validar campos de senha
    if (!validateFields({ 
      currentPassword, 
      newPassword, 
      confirmPassword 
    })) {
      return;
    }

    try {
      // Verifica a senha atual
      const response = await axios.post('/api/user/check-password', {
        currentPassword,
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.isValid) {
        // Atualiza a senha
        await axios.put('/api/user/update-password', {
          newPassword,
        }, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        // Exibe o Toast de sucesso
        setToastMessage('Senha alterada com sucesso!');
        setToastColor('success');
        setShowToast(true);

        // Limpa os campos e fecha a seção de troca de senha
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setShowChangePassword(false);
      } else {
        setPasswordError(true);

        // Exibe o Toast de erro
        setToastMessage('Senha atual incorreta.');
        setToastColor('danger');
        setShowToast(true);
      }
    } catch (error) {
      //console.error('Erro ao alterar senha:', error);
      setToastMessage('Erro ao alterar senha');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  useEffect(() => {
    const fetchUserData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      try {
        const response = await axios.get('/api/user', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        
        const fotoResponse = await axios.get(`/api/foto_user/${response.data.id}`);
        setUserFoto(fotoResponse.data.foto);
        const { nome, celular, email, matricula } = response.data;
        setUserData({ nome, celular, email, matricula });
      } catch (error) {
        //console.error('Erro ao buscar dados do usuário:', error);
      }
    };

    fetchUserData();
  }, []);

  const handleEdit = (field: string) => {
    setEditMode({ ...editMode, [field]: true });
    setTempData({ ...tempData, [field]: userData[field as keyof typeof userData] });
  };
  
  const handleSave = async (field: string) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    // Validar campo antes de salvar
    if (!validateFields({ [field]: tempData[field] })) {
      return;
    }

    if (field === 'celular' && tempData.celular.replace(/\D/g, '').length !== 11) {
      setToastMessage('Celular inválido. Digite os 11 dígitos.');
      setToastColor('danger');
      setShowToast(true);
      return;
    }

    try {
      await axios.put('/api/user/update', {
        [field]: tempData[field],
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setUserData({ ...userData, [field]: tempData[field] });
      setEditMode({ ...editMode, [field]: false });

      // Exibe o Toast de sucesso
      setToastMessage(`${field === 'email' ? 'Email' : 'Celular'} atualizado com sucesso!`);
      setToastColor('success');
      setShowToast(true);
    } catch (error) {
      //console.error('Erro ao atualizar dados:', error);

      // Exibe o Toast de erro
      setToastMessage('Erro ao atualizar dados. Tente novamente.');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const handleCancelEdit = (field: string) => {
    setEditMode({ ...editMode, [field]: false });
  };

  const handleSolicitarFundos = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    // Validar valor do crédito
    if (!validateFields({ creditValue })) {
      return;
    }

    try {
      const response2 = await axios.get('/api/user', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const usuarioNome = response2.data.nome;
      
      // Envia a solicitação de fundos ao backend
      const response = await axios.post(
        '/api/solicitar-fundos',
        { valor: parseFloat(creditValue), usuarioNome },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setShowPix(true);

      // Configura o Toast para sucesso
      setToastMessage('Solicitação de fundos enviada com sucesso!');
      setToastColor('success');
      setShowToast(true);
    } catch (error) {
      //console.error('Erro ao solicitar fundos:', error);

      // Configura o Toast para erro
      setToastMessage('Erro ao solicitar fundos. Tente novamente.');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  const handleConfirmFoto = async () => {
    const token = localStorage.getItem('token');
    if (!token || !selectedImage) return;
  
    try {
      // Envia a nova foto para o backend
      const response = await axios.post(
        '/api/update_foto_user',
        { foto: selectedImage },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
  
      if (response.data.success) {
        // Atualiza o estado da foto do usuário
        setUserFoto(selectedImage);
        setShowOptions(false);
        setSelectedImage(null);

        // Exibe o Toast de sucesso
        setToastMessage('Foto atualizada com sucesso!');
        setToastColor('success');
        setShowToast(true);
      } else {
        // Exibe o Toast de erro
        setToastMessage('Erro ao atualizar a foto. Tente novamente.');
        setToastColor('danger');
        setShowToast(true);
      }
    } catch (error) {
      //console.error('Erro ao atualizar a foto:', error);
  
      // Exibe o Toast de erro
      setToastMessage('Erro ao atualizar a foto. Tente novamente.');
      setToastColor('danger');
      setShowToast(true);
    }
  };

  // Função para lidar com a seleção de arquivo
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validar tipo de arquivo
      if (!file.type.startsWith('image/')) {
        setToastMessage('Por favor, selecione apenas arquivos de imagem.');
        setToastColor('danger');
        setShowToast(true);
        return;
      }

      // Validar tamanho do arquivo (máximo 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setToastMessage('A imagem deve ter no máximo 5MB.');
        setToastColor('danger');
        setShowToast(true);
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setUserFoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <IonSplitPane contentId="main">
      <Menu />
      <IonContent className="home-page-content">
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle className="welcome-title">Meus Dados</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  <BlockedStatus/>
                  <TaxaStatus/>
                  <NotificationIcon/>
                  <SaldoIcon/>
                  <CartButton/>
                  <LogoutButton />
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
          <IonToast
            isOpen={showToast}
            onDidDismiss={() => setShowToast(false)}
            message={toastMessage}
            duration={3000}
            color={toastColor}
            position="top"
          />
          <IonAlert
            isOpen={showAlert}
            onDidDismiss={() => setShowAlert(false)}
            header={'Tentativa de Injeção Detectada'}
            message={alertMessage}
            buttons={['OK']}
            cssClass='danger-alert'
          />
        </IonHeader>
        
        {/* Resto do código da interface permanece igual */}
        <IonCard>
          <IonItem style={{ alignItems: 'end', justifyContent: 'end' }}>
            {showOptions ? (
              <IonRow>
                <IonCol size="12" sizeMd="6">
                  <IonButton className="custom-button" expand="block" onClick={handleFileSelect}>
                    <IonIcon slot="start" icon={cameraOutline} size="large" />
                    Tirar Foto
                  </IonButton>
                  <IonButton className="custom-button" expand="block" onClick={handleFileSelect}>
                    <IonIcon slot="start" icon={imageOutline} size="large" />
                    Selecionar Imagem
                  </IonButton>
                  {selectedImage && (
                    <IonButton className="custom-button" expand="block" onClick={handleConfirmFoto}>
                      <IonIcon slot="start" icon={checkmarkOutline} size="large" />
                      Confirmar Foto
                    </IonButton>
                  )}
                  <IonButton className="custom-button" expand="block" onClick={handleCancelFoto}>
                    <IonIcon slot="start" icon={closeOutline} size="large" />
                    Cancelar
                  </IonButton>
                  <input
                    ref={fileInputRef}
                    type="file"
                    hidden
                    name="foto"
                    accept="image/*"
                    onChange={handleFileChange}
                  />
                </IonCol>
                <IonCol size="12" sizeMd="6">
                  <div className="image-container">
                    {selectedImage && <IonImg src={selectedImage} className="image-preview" />}
                  </div>
                </IonCol>
              </IonRow>
            ) : (
              <img
                src={user_foto}
                alt="Foto do usuário"
                className="imagem-ferramenta"
                onClick={handleImageClick}
                style={{ cursor: 'pointer' }}
              />
            )}
          </IonItem>
        </IonCard>

        {/* Resto do código da interface permanece igual */}
        <IonCard>
          <IonItem>
            <IonLabel>Nome</IonLabel>
            <IonText style={{ color: '#6d6d6d' }}>{userData.nome}</IonText>
          </IonItem>
          <IonItem>
            <IonLabel>Matrícula</IonLabel>
            <IonText style={{ color: '#6d6d6d' }}>{userData.matricula}</IonText>
          </IonItem>
          <IonItem>
            <IonLabel>Celular</IonLabel>
            {editMode.celular ? (
              <>
                <InputMask
                  mask="(99) 99999-9999"
                  value={tempData.celular}
                  onChange={(e) => setTempData({ ...tempData, celular: e.target.value })}
                >
                  {(inputProps: any) => (
                    <input
                      {...inputProps}
                      type="tel"
                      placeholder="(99) 99999-9999"
                      className="native-input"
                    />
                  )}
                </InputMask>
                <IonButton fill="clear" onClick={() => handleSave('celular')}>
                  <IonIcon icon={checkmarkOutline} />
                </IonButton>
                <IonButton fill="clear" onClick={() => handleCancelEdit('celular')}>
                  <IonIcon icon={closeOutline} />
                </IonButton>
              </>
            ) : (
              <>
                <IonText>{userData.celular}</IonText>
                <IonButton fill="clear" onClick={() => handleEdit('celular')}>
                  <IonIcon icon={pencilOutline} />
                </IonButton>
              </>
            )}
          </IonItem>
          <IonItem>
            <IonLabel>Email</IonLabel>
            {editMode.email ? (
              <>
                <IonInput
                  value={tempData.email}
                  onIonChange={(e) => setTempData({ ...tempData, email: e.detail.value! })}
                />
                <IonButton fill="clear" onClick={() => handleSave('email')}>
                  <IonIcon icon={checkmarkOutline} />
                </IonButton>
                <IonButton fill="clear" onClick={() => handleCancelEdit('email')}>
                  <IonIcon icon={closeOutline} />
                </IonButton>
              </>
            ) : (
              <>
                <IonText>{userData.email}</IonText>
                <IonButton fill="clear" onClick={() => handleEdit('email')}>
                  <IonIcon icon={pencilOutline} />
                </IonButton>
              </>
            )}
          </IonItem>
        </IonCard>

        {/* Resto do código da interface permanece igual */}
        <IonCard>
          <IonItem button onClick={() => setShowChangePassword(!showChangePassword)}>
            <IonLabel>Trocar Senha</IonLabel>
            <IonIcon
              icon={showChangePassword ? chevronUpOutline : chevronDownOutline}
              slot="end"
            />
          </IonItem>
          {showChangePassword && (
            <>
              <IonItem>
                <IonLabel style={{ whiteSpace: 'nowrap' }}>Senha Atual: </IonLabel>
                <IonInput
                  type={showPasswordAT ? "text" : "password"}
                  value={currentPassword}
                  onIonChange={(e) => setCurrentPassword(e.detail.value!)}
                />
                {passwordError && (
                  <IonNote color="danger" style={{ marginTop: 'auto', marginBottom: 'auto' }}>Senha atual incorreta</IonNote>
                )}
                <i
                  className={`fa ${showPasswordAT ? "fa-eye-slash" : "fa-eye"}`}
                  aria-hidden="true"
                  onClick={() => setShowPasswordAT(!showPasswordAT)}
                  style={{
                    position: "absolute",
                    top: "50%",
                    right: "20px",
                    transform: "translateY(-50%)",
                    cursor: "pointer",
                    color: '#fff',
                    zIndex: 10,
                  }}
                ></i>
              </IonItem>
              <IonItem >
                <IonLabel style={{ whiteSpace: 'nowrap' }}>Nova Senha:</IonLabel>
                <IonInput
                  type={showPasswordNV ? "text" : "password"}
                  value={newPassword}
                  onIonChange={(e) => setNewPassword(e.detail.value!)}
                />
                <i
                  className={`fa ${showPasswordNV ? "fa-eye-slash" : "fa-eye"}`}
                  aria-hidden="true"
                  onClick={() => setShowPasswordNV(!showPasswordNV)}
                  style={{
                    position: "absolute",
                    top: "50%",
                    right: "20px",
                    transform: "translateY(-50%)",
                    cursor: "pointer",
                    color: '#fff',
                    zIndex: 10,
                  }}
                ></i>
              </IonItem>
              <IonItem style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <IonLabel style={{ whiteSpace: 'nowrap' }}>Confirmar Senha: </IonLabel>
                <IonInput
                  type={showPasswordNV ? "text" : "password"}
                  value={confirmPassword}
                  onIonChange={(e) => setConfirmPassword(e.detail.value!)}
                />
                {passwordMismatch && (
                  <IonNote color="danger" style={{ marginTop: 'auto', marginBottom: 'auto', whiteSpace: 'nowrap'}}>As senhas não coincidem</IonNote>
                )}
              </IonItem>
              <IonItem>
                <IonButton
                  onClick={handleChangePassword}
                  disabled={!newPassword || !confirmPassword || passwordMismatch}
                  className='custom-button-final12'
                >
                  Alterar Senha
                </IonButton>
              </IonItem>
            </>
          )}
        </IonCard>

        <IonCard>
          <IonItem>
            <IonLabel style={{ whiteSpace: 'nowrap' }}>Adicionar Fundos:</IonLabel>
            <IonInput
              type="number"
              value={creditValue}
              placeholder="Digite o valor (ex: 10.00)"
              onIonChange={(e) => {
                const value = parseFloat(e.detail.value!);
                if (value >= 0.01) {
                  setCreditValue(value.toFixed(2));
                } else {
                  setCreditValue('');
                }
              }}
              min="0.01"
              step="0.01"
            />
            <IonButton
              onClick={handleSolicitarFundos}
              disabled={!creditValue || parseFloat(creditValue) < 0.01}
              className='custom-button-finalp'
            >
              Confirmar
            </IonButton>
          </IonItem>
          {showPix && (
            <IonItem>
              <IonLabel>
                <p>Chave PIX: labhardwarecamtuc@gmail.com</p>
                <p>Envia o comprovante do pix à este número: 93 923 35 35 61</p>
                <p>O prazo útil para a atualização do seu saldo é de 2 dias.</p>
              </IonLabel>
            </IonItem>
          )}
        </IonCard>
      </IonContent>
    </IonSplitPane>
  );
};

export default Perfil;
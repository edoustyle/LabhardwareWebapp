import {
  IonButtons, IonContent, IonHeader, IonMenuButton,
  IonImg, IonTitle, IonToolbar, IonIcon, IonButton, IonSplitPane,
  IonInput, IonTextarea, IonSelect, IonSelectOption, IonItem, IonLabel,
  IonGrid, IonRow, IonCol, useIonAlert, useIonToast, IonAlert
} from '@ionic/react';
import { cameraOutline, imageOutline } from 'ionicons/icons';
import './AddFerramenta.css';
import MenuAdm from '../components/MenuAdm';
import LogoutButton from '../components/LogoutButton';
import NotificationIcon from '../components/NotificationIcon';
import React, { useRef, useState } from 'react';
import axios from 'axios';
import CameraComponent from '../components/Camera';

const AddFerramenta: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nome: '',
    descricao: '',
    estado: '',
    preco: '',
    quantidade_total: '',
    finalidade: '',
    categoria: '',
    condicoes_uso: '',
    qtd_max_emprestimo: '',
    especificacoes: '',
    foto: null as File | null,
  });
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();
  const [showCamera, setShowCamera] = useState(false);
  const [showSecurityAlert, setShowSecurityAlert] = useState(false);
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
      /eval\(|exec\(|system\(/gi, // Funções de execução de código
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
      .replace(/['";\\]/g, '')
      .replace(/eval\(|exec\(|system\(/gi, '');
  };

  // Validar campos antes do envio
  const validateFields = (): boolean => {
    const fieldsToValidate = {
      nome: formData.nome,
      descricao: formData.descricao,
      estado: formData.estado,
      finalidade: formData.finalidade,
      categoria: formData.categoria,
      condicoes_uso: formData.condicoes_uso,
      especificacoes: formData.especificacoes,
    };

    for (const [field, value] of Object.entries(fieldsToValidate)) {
      if (hasInjection(value)) {
        setAlertMessage(`Foram detectados caracteres ou padrões maliciosos no campo ${field}. Por favor, revise as informações.`);
        setShowSecurityAlert(true);
        return false;
      }
    }

    // Validações adicionais
    if (!formData.nome.trim()) {
      setAlertMessage('O nome do item é obrigatório.');
      setShowSecurityAlert(true);
      return false;
    }

    if (!formData.descricao.trim()) {
      setAlertMessage('A descrição do item é obrigatória.');
      setShowSecurityAlert(true);
      return false;
    }

    if (!formData.estado) {
      setAlertMessage('O estado do item é obrigatório.');
      setShowSecurityAlert(true);
      return false;
    }

    if (!formData.categoria) {
      setAlertMessage('A categoria do item é obrigatória.');
      setShowSecurityAlert(true);
      return false;
    }

    if (!formData.finalidade) {
      setAlertMessage('A finalidade do item é obrigatória.');
      setShowSecurityAlert(true);
      return false;
    }

    if (!formData.quantidade_total || parseInt(formData.quantidade_total) < 1) {
      setAlertMessage('A quantidade total deve ser pelo menos 1.');
      setShowSecurityAlert(true);
      return false;
    }

    if (!formData.qtd_max_emprestimo || parseInt(formData.qtd_max_emprestimo) < 1) {
      setAlertMessage('A quantidade máxima por empréstimo deve ser pelo menos 1.');
      setShowSecurityAlert(true);
      return false;
    }

    if (!formData.preco) {
      setAlertMessage('O preço do item é obrigatório.');
      setShowSecurityAlert(true);
      return false;
    }

    return true;
  };

  const handleFileSelect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleTakePhoto = async () => {
    try {
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

      if (isMobile) {
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.capture = 'environment';
        fileInput.onchange = (e) => {
          const target = e.target as HTMLInputElement;
          const file = target.files?.[0];
          if (file) {
            // Validar tipo de arquivo
            if (!file.type.startsWith('image/')) {
              presentToast({
                message: 'Por favor, selecione apenas arquivos de imagem.',
                duration: 3000,
                color: 'danger'
              });
              return;
            }

            // Validar tamanho do arquivo (máximo 5MB)
            if (file.size > 5 * 1024 * 1024) {
              presentToast({
                message: 'A imagem deve ter no máximo 5MB.',
                duration: 3000,
                color: 'danger'
              });
              return;
            }

            const reader = new FileReader();
            reader.onload = (event) => {
              if (event.target?.result) {
                setSelectedImage(event.target.result as string);
              }
            };
            reader.onerror = () => {
              console.error('Erro ao ler a imagem');
            };
            reader.readAsDataURL(file);
          }
        };
        fileInput.click();
      } else {
        setShowCamera(true);
      }
    } catch (error) {
      console.error('Erro ao acessar a câmera:', error);
      presentToast({
        message: 'Erro ao acessar a câmera.',
        duration: 3000,
        color: 'danger'
      });
    }
  };

  const handleCloseCamera = () => {
    setShowCamera(false);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      presentToast({
        message: 'Por favor, selecione apenas arquivos de imagem.',
        duration: 3000,
        color: 'danger'
      });
      return;
    }

    // Validar tamanho do arquivo (máximo 5MB)
    if (file.size > 5 * 1024 * 1024) {
      presentToast({
        message: 'A imagem deve ter no máximo 5MB.',
        duration: 3000,
        color: 'danger'
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(reader.result as string);
      setFormData({ ...formData, foto: file });
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (event: any) => {
    const { name, value } = event.target;
    
    // Validar entrada antes de atualizar o estado
    if (hasInjection(value)) {
      setAlertMessage(`Caracteres inválidos detectados no campo ${name}.`);
      setShowSecurityAlert(true);
      return;
    }

    if (event.target.type === 'number') {
      let numericValue = parseInt(value, 10);

      if (isNaN(numericValue) || numericValue < 1) {
        numericValue = 1;
      }

      setFormData({ ...formData, [name]: numericValue });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handlePriceChange = (event: CustomEvent) => {
    let value = event.detail.value || '';
    value = value.replace(/\D/g, '');
    const formattedValue = formatCurrency(value);
    setFormData({ ...formData, preco: formattedValue });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLIonInputElement>) => {
    if (!/[0-9]/.test(event.key) && event.key !== 'Backspace' && event.key !== 'Delete') {
      event.preventDefault();
    }
  };

  const formatCurrency = (value: string) => {
    const numberValue = parseFloat(value) / 100;
    return numberValue.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Validar todos os campos antes do envio
    if (!validateFields()) {
      return;
    }

    const preparePriceForDatabase = (price: any) => {
      return parseFloat(price.replace(/[^\d,]/g, '').replace(',', '.')).toFixed(2);
    };

    const formDataToSend = new FormData();

    // Sanitizar todos os campos de texto antes de enviar
    formDataToSend.append("nome", sanitizeInput(formData.nome));
    formDataToSend.append("descricao", sanitizeInput(formData.descricao));
    formDataToSend.append("estado", sanitizeInput(formData.estado));
    formDataToSend.append('preco', preparePriceForDatabase(formData.preco));
    formDataToSend.append("quantidade_total", formData.quantidade_total.toString());
    formDataToSend.append("finalidade", sanitizeInput(formData.finalidade));
    formDataToSend.append("categoria", sanitizeInput(formData.categoria));
    formDataToSend.append("condicoes_uso", sanitizeInput(formData.condicoes_uso));
    formDataToSend.append("qtd_max_emprestimo", formData.qtd_max_emprestimo.toString());
    formDataToSend.append("especificacoes", sanitizeInput(formData.especificacoes));

    // Adicionando a foto
    if (formData.foto) {
      formDataToSend.append("foto", formData.foto);
    }

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('/api/addferramenta', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });
      
      presentToast({ 
        message: 'Ferramenta cadastrada com sucesso!', 
        duration: 2000, 
        color: 'success' 
      });
      
      setTimeout(() => {
        window.location.href = '/ferramentas-cadastradas';
      }, 2000);

    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        if (error.response) {
          const responseData = error.response.data as {
            errors?: Array<{ field?: string; message: string }>;
            message?: string;
          };

          if (responseData.errors) {
            const errorMessages = responseData.errors.map(err =>
              `${err.field ? `${err.field}: ` : ''}${err.message}`
            ).join('\n');

            presentAlert({
              header: 'Erro de Validação',
              message: errorMessages,
              buttons: ['OK']
            });
          } else if (responseData.message) {
            presentAlert({
              header: 'Erro',
              message: responseData.message,
              buttons: ['OK']
            });
          } else {
            presentAlert({
              header: 'Erro',
              message: 'Ocorreu um erro ao processar sua solicitação.',
              buttons: ['OK']
            });
          }
        } else if (error.request) {
          presentAlert({
            header: 'Erro de Conexão',
            message: 'Não foi possível conectar ao servidor.',
            buttons: ['OK']
          });
        } else {
          presentAlert({
            header: 'Erro',
            message: error.message,
            buttons: ['OK']
          });
        }
      } else if (error instanceof Error) {
        presentAlert({
          header: 'Erro',
          message: error.message,
          buttons: ['OK']
        });
      } else {
        presentAlert({
          header: 'Erro',
          message: 'Ocorreu um erro inesperado.',
          buttons: ['OK']
        });
      }
    }
  };

  return (
    <IonSplitPane contentId="main">
      <MenuAdm />
      <IonContent className="add-ferramenta-content">
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle className="welcome-title">Adicionar Item</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  <NotificationIcon />
                  <LogoutButton />
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
        </IonHeader>

        <IonGrid>
          <IonRow>
            <IonCol>
              <IonItem>
                <IonLabel position="stacked">Nome do Item <i className='obrigatorio' style={{ color: 'red', fontSize: '22px' }}>*</i></IonLabel>
                <IonTextarea 
                  name="nome" 
                  placeholder="Digite o nome do item" 
                  onIonChange={handleInputChange} 
                />
              </IonItem>

              <IonItem>
                <IonLabel position="stacked">Descrição Geral <i className='obrigatorio' style={{ color: 'red', fontSize: '22px' }}>*</i></IonLabel>
                <IonTextarea 
                  name="descricao" 
                  placeholder="Digite a descrição completa" 
                  onIonChange={handleInputChange} 
                />
              </IonItem>

              <IonItem>
                <IonLabel position="stacked">Condições de Uso (Opcional)</IonLabel>
                <IonTextarea 
                  name="condicoes_uso" 
                  placeholder="Digite as condições de uso" 
                  onIonChange={handleInputChange} 
                />
              </IonItem>

              <IonItem>
                <IonLabel position="stacked">Especificações (Opcional)</IonLabel>
                <IonTextarea 
                  name="especificacoes" 
                  placeholder="Digite as especificações do item" 
                  onIonChange={handleInputChange} 
                />
              </IonItem>

              {/* Resto dos campos permanecem iguais */}
              <IonItem>
                <IonLabel>Estado <i className='obrigatorio' style={{ color: 'red', fontSize: '18px' }}>*</i></IonLabel>
                <IonSelect
                  name="estado"
                  placeholder="Selecione o estado"
                  onIonChange={handleInputChange}
                >
                  <IonSelectOption value="bom">Bom</IonSelectOption>
                  <IonSelectOption value="regular">Regular</IonSelectOption>
                  <IonSelectOption value="danificado">Danificado</IonSelectOption>
                  <IonSelectOption value="indisponivel">Indisponível</IonSelectOption>
                </IonSelect>
              </IonItem>

              <IonItem>
                <IonLabel>Categoria <i className='obrigatorio' style={{ color: 'red', fontSize: '18px' }}>*</i></IonLabel>
                <IonSelect
                  name="categoria"
                  placeholder="Selecione a categoria"
                  onIonChange={handleInputChange}
                >
                  <IonSelectOption value="eletricas">Ferramentas Elétricas</IonSelectOption>
                  <IonSelectOption value="manuais">Ferramentas Manuais</IonSelectOption>
                  <IonSelectOption value="medicao">Instrumentos de Medição</IonSelectOption>
                  <IonSelectOption value="fixadores">Fixadores</IonSelectOption>
                  <IonSelectOption value="eletronicos">Componentes Eletrônicos</IonSelectOption>
                  <IonSelectOption value="placas">Placas de Circuito</IonSelectOption>
                  <IonSelectOption value="soldagem">Ferramentas de Soldagem</IonSelectOption>
                  <IonSelectOption value="isolamento">Materiais de Isolamento</IonSelectOption>
                  <IonSelectOption value="conexao">Componentes de Conexão</IonSelectOption>
                  <IonSelectOption value="armazenamento">Armazenamento</IonSelectOption>
                  <IonSelectOption value="kit_comp">Kit de Componentes</IonSelectOption>
                  <IonSelectOption value="conj_ferra">Conjunto de Ferramentas</IonSelectOption>
                  <IonSelectOption value="outros">Outros</IonSelectOption>
                </IonSelect>
              </IonItem>

              <IonItem className='custom-item'>
                <IonLabel position='stacked'>Quantidade Total <i className='obrigatorio' style={{ color: 'red', fontSize: '20px' }}>*</i></IonLabel>
                <IonInput
                  name="quantidade_total"
                  type="number"
                  min="1"
                  placeholder="Digite a quantidade total"
                  value={formData.quantidade_total}
                  onIonChange={handleInputChange}
                />
              </IonItem>

              <IonItem className='custom-item'>
                <IonLabel position='stacked'>Quantidade Max Por Empréstimo <i className='obrigatorio' style={{ color: 'red', fontSize: '20px' }}>*</i></IonLabel>
                <IonInput
                  name="qtd_max_emprestimo"
                  type="number"
                  min="1"
                  placeholder="Digite a quantidade máxima por empréstimo"
                  value={formData.qtd_max_emprestimo}
                  onIonChange={handleInputChange}
                />
              </IonItem>

              <IonItem className='custom-item'>
                <IonLabel position='stacked'>Preço <i className='obrigatorio' style={{ color: 'red', fontSize: '20px' }}>*</i></IonLabel>
                <IonInput
                  value={formData.preco}
                  placeholder="R$ 0,00"
                  onIonChange={handlePriceChange}
                  onKeyDown={handleKeyDown}
                  inputmode="numeric"
                />
              </IonItem>

              <IonItem>
                <IonLabel>Finalidade <i className='obrigatorio' style={{ color: 'red', fontSize: '18px' }}>*</i></IonLabel>
                <IonSelect name="finalidade" placeholder="Selecione a finalidade" onIonChange={handleInputChange}>
                  <IonSelectOption value="Venda">Venda</IonSelectOption>
                  <IonSelectOption value="Empréstimo">Empréstimo</IonSelectOption>
                </IonSelect>
              </IonItem>

              <IonItem>
                <IonLabel position="stacked">Imagem do Item (Opcional)</IonLabel>
                <IonRow>
                  <IonCol size="12" sizeMd="6">
                    <IonButton className="custom-button" expand="block" onClick={handleTakePhoto}>
                      <IonIcon slot="start" icon={cameraOutline} size="large" />
                      Tirar Foto
                    </IonButton>
                    <IonButton className="custom-button" expand="block" onClick={handleFileSelect}>
                      <IonIcon slot="start" icon={imageOutline} size="large" />
                      Selecionar Imagem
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
                      {selectedImage && (
                        <IonImg src={selectedImage} className="image-preview" />
                      )}
                    </div>
                  </IonCol>
                  {showCamera && <CameraComponent onCapture={(image) => setSelectedImage(image)} onClose={() => setShowCamera(false)} />}
                </IonRow>
                <IonItem className='obrigatorios'>
                  <div style={{ fontSize: '10px', color: 'red' }}>* Campos Obrigatórios</div>
                </IonItem>
              </IonItem>

              <form onSubmit={handleSubmit}>
                <IonButton type='submit' className="custom-button-final" expand="full" color="primary">
                  Confirmar Cadastro
                </IonButton>
              </form>
            </IonCol>
          </IonRow>
        </IonGrid>

        <IonAlert
          isOpen={showSecurityAlert}
          onDidDismiss={() => setShowSecurityAlert(false)}
          header={'Tentativa de Injeção Detectada'}
          message={alertMessage}
          buttons={['OK']}
          cssClass='danger-alert'
        />
      </IonContent>
    </IonSplitPane>
  );
};

export default AddFerramenta;
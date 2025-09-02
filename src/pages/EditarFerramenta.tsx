import {
  IonButtons, IonContent, IonHeader, IonMenuButton, IonTitle,
  IonToolbar, IonIcon, IonButton, IonSplitPane, IonInput, IonTextarea, IonSelect,
  IonSelectOption, IonItem, IonLabel, IonGrid, IonRow, IonCol, useIonAlert, useIonToast,
  IonImg, IonSpinner, IonAlert
} from '@ionic/react';
import { cameraOutline, imageOutline, alertCircleOutline } from 'ionicons/icons';
import './EditarFerramenta.css';
import MenuAdm from '../components/MenuAdm';
import { useParams } from 'react-router-dom';
import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import NotificationIcon from '../components/NotificationIcon';
import LogoutButton from '../components/LogoutButton';
import CameraComponent from '../components/Camera';

const EditarFerramenta: React.FC = () => {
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
  const { id } = useParams<{ id: string }>();
  const [showCamera, setShowCamera] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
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

  // Busca os dados da ferramenta para preenchimento inicial
  const fetchFerramenta = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`/api/ferramenta/${id}`);
      const ferramenta = response.data;

      // Converte Buffer para Base64, caso necessário
      if (ferramenta.foto?.type === 'Buffer') {
        const buffer = ferramenta.foto.data;
        const fotoBase64 = `data:image/png;base64,${Buffer.from(buffer).toString('base64')}`;
        setSelectedImage(fotoBase64);
      } else if (ferramenta.foto === null || ferramenta.foto === undefined) {
        setSelectedImage(null);
      } else {
        setSelectedImage(ferramenta.foto);
      }
      
      const formattedPrice = formatCurrency(ferramenta.preco);
      setFormData({
        ...ferramenta,
        preco: formattedPrice,
        foto: null,
      });
    } catch (error) {
      console.error("Erro ao carregar ferramenta:", error);
      setError('Erro ao carregar ferramenta. Tente novamente mais tarde.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFerramenta();
  }, [id]);

  const handleFileSelect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];
      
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

      setFormData((prevData) => ({ ...prevData, foto: file }));
      const reader = new FileReader();
      reader.onload = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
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

  const handleKeyDown = (event: React.KeyboardEvent<HTMLIonInputElement>) => {
    if (!/[0-9]/.test(event.key) && event.key !== 'Backspace' && event.key !== 'Delete') {
      event.preventDefault();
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

            // Validar tamanho do arquivo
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

  const handlePriceChange = (event: any) => {
    let value = event.detail.value || '';
    value = value.replace(/\D/g, '');
    const formattedValue = formatCurrency(value);
    setFormData({ ...formData, preco: formattedValue });
  };

  const formatCurrency = (value: string) => {
    if (!value) return 'R$ 0,00';
    value = value.replace(/\D/g, '');
    const number = (parseInt(value, 10) / 100).toFixed(2);
    const numberAsNumber = parseFloat(number);

    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(numberAsNumber);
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
    formDataToSend.append('nome', sanitizeInput(formData.nome));
    formDataToSend.append('descricao', sanitizeInput(formData.descricao));
    formDataToSend.append('estado', sanitizeInput(formData.estado));
    formDataToSend.append('preco', preparePriceForDatabase(formData.preco));
    formDataToSend.append('quantidade_total', formData.quantidade_total.toString());
    formDataToSend.append('finalidade', sanitizeInput(formData.finalidade));
    formDataToSend.append('categoria', sanitizeInput(formData.categoria));
    formDataToSend.append('condicoes_uso', sanitizeInput(formData.condicoes_uso));
    formDataToSend.append('especificacoes', sanitizeInput(formData.especificacoes));
    formDataToSend.append('qtd_max_emprestimo', formData.qtd_max_emprestimo.toString());

    // Adiciona a foto somente se ela existir
    if (formData.foto) {
      formDataToSend.append('foto', formData.foto);
    }

    try {
      const token = localStorage.getItem('token');
      await axios.put(`/api/editferramenta/${id}`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });
      
      presentToast({ 
        message: 'Ferramenta atualizada com sucesso!', 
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
      <IonContent className="editar-ferramenta-content">
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            <IonTitle className="title">Editar Item</IonTitle>
            <IonButtons slot="end">
              <NotificationIcon />
              <LogoutButton />
            </IonButtons>
          </IonToolbar>
        </IonHeader>

        <IonGrid className="custom-grid">
          <IonRow style={{ alignItems: 'center', justifyContent: 'center' }}>
            {loading && (
              <div className="loading-overlay">
                <div className="loading-content">
                  <IonSpinner name="crescent" />
                  <p>Carregando item...</p>
                </div>
              </div>
            )}
            {error && (
              <div className="error-overlay">
                <div className="error-content">
                  <p>{error}</p>
                  <IonButton
                    onClick={fetchFerramenta}
                    fill="solid"
                    color="primary"
                    className="retry-button"
                  >
                    Tentar novamente
                  </IonButton>
                </div>
              </div>
            )}
            {!loading && !error && [formData].length === 0 && (
              <div className="empty-state">
                <IonIcon icon={alertCircleOutline} size="large" />
                <p>Item não encontrado.</p>
                {searchTerm && (
                  <IonButton
                    onClick={() => setSearchTerm('')}
                    fill="clear"
                  >
                    Limpar pesquisa
                  </IonButton>
                )}
              </div>
            )}
          </IonRow>
          
          <form onSubmit={handleSubmit}>
            <IonRow>
              <IonCol>
                <IonItem className='custom-item'>
                  <IonLabel position="stacked">Nome da Ferramenta <i className='obrigatorio' style={{ color: 'red', fontSize: '22px' }}>*</i></IonLabel>
                  <IonInput 
                    name="nome" 
                    value={formData.nome} 
                    onIonChange={handleInputChange} 
                  />
                </IonItem>

                <IonItem className='custom-item'>
                  <IonLabel position="stacked">Descrição Geral <i className='obrigatorio' style={{ color: 'red', fontSize: '22px' }}>*</i></IonLabel>
                  <IonTextarea 
                    name="descricao" 
                    value={formData.descricao} 
                    onIonChange={handleInputChange} 
                  />
                </IonItem>

                <IonItem className='custom-item'>
                  <IonLabel position="stacked">Condições de Uso (Opcional)</IonLabel>
                  <IonTextarea
                    name="condicoes_uso"
                    value={formData.condicoes_uso}
                    onIonChange={handleInputChange}
                  />
                </IonItem>

                <IonItem className='custom-item'>
                  <IonLabel position="stacked">Especificações (Opcional)</IonLabel>
                  <IonTextarea
                    name="especificacoes"
                    value={formData.especificacoes}
                    onIonChange={handleInputChange}
                  />
                </IonItem>

                <IonItem>
                  <IonLabel>Estado <i className='obrigatorio' style={{ color: 'red', fontSize: '18px' }}>*</i></IonLabel>
                  <IonSelect
                    name="estado"
                    value={formData.estado}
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
                    value={formData.categoria}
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
                    <IonSelectOption value="kit_Comp">Kit de Componentes</IonSelectOption>
                    <IonSelectOption value="conj_ferra">Conjunto de Ferramentas</IonSelectOption>
                    <IonSelectOption value="outros">Outros</IonSelectOption>
                  </IonSelect>
                </IonItem>

                <IonItem className='custom-item'>
                  <IonLabel position="stacked">Quantidade Total <i className='obrigatorio' style={{ color: 'red', fontSize: '22px' }}>*</i></IonLabel>
                  <IonInput
                    name="quantidade_total"
                    min="1"
                    value={formData.quantidade_total}
                    onIonChange={handleInputChange}
                    type="number"
                  />
                </IonItem>

                <IonItem className='custom-item'>
                  <IonLabel position="stacked">Quantidade Máxima Por Empréstimo <i className='obrigatorio' style={{ color: 'red', fontSize: '22px' }}>*</i></IonLabel>
                  <IonInput
                    name="qtd_max_emprestimo"
                    min="1"
                    value={formData.qtd_max_emprestimo}
                    onIonChange={handleInputChange}
                    type="number"
                  />
                </IonItem>

                <IonItem className='custom-item'>
                  <IonLabel position="stacked">Preço <i className='obrigatorio' style={{ color: 'red', fontSize: '22px' }}>*</i></IonLabel>
                  <IonInput
                    value={formData.preco}
                    placeholder="R$ 0,00"
                    onIonChange={handlePriceChange}
                    onKeyDown={handleKeyDown}
                    inputMode="numeric"
                  />
                </IonItem>

                <IonItem>
                  <IonLabel>Finalidade <i className='obrigatorio' style={{ color: 'red', fontSize: '22px' }}>*</i></IonLabel>
                  <IonSelect
                    name="finalidade"
                    value={formData.finalidade}
                    onIonChange={handleInputChange}
                  >
                    <IonSelectOption value="Venda">Venda</IonSelectOption>
                    <IonSelectOption value="Empréstimo">Empréstimo</IonSelectOption>
                    <IonSelectOption value="Ambos">Ambos</IonSelectOption>
                  </IonSelect>
                </IonItem>

                <IonItem className='custom-item2'>
                  <IonLabel position="stacked">Imagem da Ferramenta</IonLabel>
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
                      {selectedImage && (
                        <div className="image-container">
                          <IonImg src={selectedImage} className="image-preview" />
                        </div>
                      )}
                    </IonCol>
                    {showCamera && <CameraComponent onCapture={(image) => setSelectedImage(image)} onClose={() => setShowCamera(false)} />}
                  </IonRow>
                </IonItem>

                <IonButton type="submit" className="custom-button-final" expand="full" color="primary">
                  Salvar Alterações
                </IonButton>
              </IonCol>
            </IonRow>
          </form>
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

export default EditarFerramenta;
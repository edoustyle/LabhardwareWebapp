import {
  IonButtons, IonContent, IonHeader, IonMenuButton, IonTitle,
  IonToolbar, IonIcon, IonButton, IonSplitPane, IonInput, IonTextarea,
  IonSelect, IonSelectOption, IonItem, IonLabel, IonGrid, IonRow, IonCol,
  useIonAlert, useIonToast, IonImg, IonText, IonSpinner
} from '@ionic/react';
import { alertCircleOutline, cameraOutline, imageOutline } from 'ionicons/icons';
import './AvDevId.css';
import MenuAdm from '../components/MenuAdm';
import { useParams } from 'react-router-dom';
import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import LogoutButton from '../components/LogoutButton';
import NotificationIcon from '../components/NotificationIcon';
import CameraComponent from '../components/Camera';

const AvDevId: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nome: '',
    estado: '',
    quantidade: '',
    visto: '',
    observ: '',
    foto: null as File | null,
  });

  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();
  const { id } = useParams<{ id: string }>();
  const [emprestimo, setEmprestimo] = useState(null);
  const [id_ferramenta, setIdFerramenta] = useState(null);
  const [quantidadeDanificada, setQuantidadeDanificada] = useState<number | null>(null);
  const [id_usuario, setIdUsuario] = useState(null);
  const [nome_user, setNome_user] = useState(null);
  const [showCamera, setShowCamera] = useState(false); // Controla a exibição da câmera
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(''); // Para pesquisa de ferramentas

  // Primeiro useEffect: Buscar os dados do empréstimo
  const fetchEmprestimo = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`/api/loans/${id}`);
      setEmprestimo(response.data); // Salva os dados do empréstimo no 
      setIdFerramenta(response.data.id_ferramenta);
      setIdUsuario(response.data.id_usuario);
      // Atualiza apenas a quantidade no formData
      setFormData(prevData => ({
        ...prevData,
        quantidade: response.data.quantidade
      }));
    } catch (error) {
      console.error("Erro ao carregar empréstimo:", error);
      presentAlert({
        header: 'Erro',
        message: 'Erro ao carregar empréstimo. Tente novamente mais tarde.',
        buttons: ['OK'],
      });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchEmprestimo();
  }, [id, presentAlert]);

  useEffect(() => {
    if (!emprestimo) return; // Garante que só executa quando os dados do empréstimo estiverem disponíveis
    const fetchFerramentaAndUser = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
        // Dispara as requisições em paralelo
        const [ferramentaRes, userRes] = await Promise.allSettled([
          axios.get(`/api/ferramenta/${id_ferramenta}`),
          axios.get(`/api/get-user/${id_usuario}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
        ]);

        // Verifica cada resposta individualmente
        if (ferramentaRes.status === 'fulfilled') {
          const ferramenta = ferramentaRes.value.data;

          /*
          // Tratamento da imagem
          if (ferramenta.foto?.type === 'Buffer') {
            const buffer = ferramenta.foto.data;
            const fotoBase64 = `data:image/png;base64,${Buffer.from(buffer).toString('base64')}`;
            setSelectedImage(fotoBase64);
          } else {
            setSelectedImage(ferramenta.foto || null);
          }*/

          // Atualiza o formulário com os dados da ferramenta, sem sobrescrever a quantidade já definida
          setFormData((prevData) => ({
            ...prevData,
            ...ferramenta,
            foto: null, // Inicializa como nulo para ser tratado ao fazer upload
          }));
        } else {
          console.error('Erro ao buscar ferramenta:', ferramentaRes.reason);
          presentAlert({
            header: 'Erro',
            message: 'Erro ao carregar ferramenta. Tente novamente mais tarde.',
            buttons: ['OK'],
          });
        }

        if (userRes.status === 'fulfilled') {
          setNome_user(userRes.value.data.nome);
        } else {
          console.error('Erro ao buscar usuário:', userRes.reason);
          presentAlert({
            header: 'Erro',
            message: 'Erro ao carregar informações do usuário. Tente novamente mais tarde.',
            buttons: ['OK'],
          });
        }
      } catch (error) {
        console.error('Erro ao buscar informações:', error);
        presentAlert({
          header: 'Erro',
          message: 'Erro ao carregar informações. Tente novamente mais tarde.',
          buttons: ['OK'],
        });
      }
    };
    fetchFerramentaAndUser();
  }, [emprestimo, presentAlert]); // Executa quando "emprestimo" for atualizado

  const handleFileSelect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];
      setFormData((prevData) => ({ ...prevData, foto: file })); // Atualiza o estado com o arquivo
      const reader = new FileReader();
      reader.onload = () => {
        setSelectedImage(reader.result as string); // Atualiza o preview da imagem
      };
      reader.readAsDataURL(file);
    }
  };

  const handleInputChange = (event: any) => {
    const { name, value } = event.target;

    // Se o campo for 'quantidade', aplica a conversão para número
    if (name === "quantidade") {
      let numericValue = parseInt(value, 10);

      // Se for inválido ou menor que 1, define como 1
      if (isNaN(numericValue) || numericValue < 1) {
        numericValue = 1;
      }

      setFormData({ ...formData, [name]: numericValue });
    } else {
      // Para os demais campos, mantém o valor original (texto)
      setFormData({ ...formData, [name]: value });
      // Reseta a quantidade danificada caso o estado mude para algo diferente de "danificado"
      if (name === "estado" && value !== "Danificado") {
        setQuantidadeDanificada(null);
      }
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLIonInputElement>) => {
    // Permite apenas números, backspace e delete
    if (!/[0-9]/.test(event.key) && event.key !== 'Backspace' && event.key !== 'Delete') {
      event.preventDefault();
    }
  };

  // Função para abrir a câmera
  const handleTakePhoto = async () => {
    // Função para abrir a câmera
    try {
      // Verifica se é mobile
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

      if (isMobile) {
        // Abre a câmera nativa no mobile
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.capture = 'environment'; // 'environment' para câmera traseira
        fileInput.onchange = (e) => {
          const target = e.target as HTMLInputElement;
          const file = target.files?.[0];
          if (file) {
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
        // Implementação existente para desktop
        setShowCamera(true);
      }
    } catch (error) {
      console.error('Erro ao acessar a câmera:', error);
      // Mostrar mensagem de erro para o usuário
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formDataToSend = new FormData();

    // Verifica se id_usuario e id_ferramenta estão definidos corretamente antes de enviar a requisição
    if (!id_usuario || !id_ferramenta || !nome_user) {
      presentAlert({ header: 'Erro', message: 'ID do usuário ou da ferramenta não está disponível.', buttons: ['OK'] });
      return;
    }

    // Adiciona todos os campos diretamente no FormData
    formDataToSend.append('estado', formData.estado);
    formDataToSend.append('quantidade', formData.quantidade.toString()); // Converte para string
    formDataToSend.append('observ', formData.observ);
    formDataToSend.append('visto', formData.visto);
    formDataToSend.append('nome', formData.nome);
    formDataToSend.append('id_ferramenta', id_ferramenta);
    formDataToSend.append('id_usuario', id_usuario);
    formDataToSend.append('nome_user', nome_user);
    console.log(formData.foto);
    // Adiciona a foto somente se ela existir
    if (formData.foto) {
      console.log('Adicionando foto ao FormData:', formData.foto);
      formDataToSend.append('foto', formData.foto);
    }
    // Envia a quantidade danificada ou faltando
    if (formData.estado === 'Danificado' || formData.estado === "Faltando") {
      formDataToSend.append('qtdDanificado', quantidadeDanificada?.toString() || '1');
    } else {
      formDataToSend.append('qtdDanificado', '0'); // Envia 0 se não estiver danificado
    }

    // Verifique o conteúdo de formDataToSend
    formDataToSend.forEach((value, key) => {
      console.log(`${key}: ${value}`);
    });

    try {
      const token = localStorage.getItem('token');
      await axios.put(`/api/avaliacao-dev/${id}`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });
      presentToast({ message: 'Analise de devolução efetuada com sucesso!', duration: 2000, color: 'success' });
    } catch (error) {
      console.error('Erro ao enviar os dados:', error);
      presentAlert({ header: 'Erro', message: 'Erro ao efetuar a analise de devolução. Tente novamente.', buttons: ['OK'] });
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
            {/* Container scrollável para os botões */}
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle className="welcome-title">Avaliando Item Devolvido</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  <NotificationIcon />
                  <LogoutButton />
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
        </IonHeader>
        <IonRow style={{ alignItems: 'center', justifyContent: 'center' }}>
          {(loading) && (
            <div className="loading-overlay">
              <div className="loading-content">
                <IonSpinner name="crescent" />
                <p>Carregando itens...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="error-overlay">
              <div className="error-content">
                <p>{error}</p>
                <IonButton
                  onClick={fetchEmprestimo}
                  fill="solid"
                  color="primary"
                  className="retry-button"
                >
                  Tentar novamente
                </IonButton>
              </div>
            </div>
          )}
          {/* Exibe mensagem quando não há ferramentas encontradas */}
          {!loading && !error && emprestimo && [emprestimo].length === 0 && (
            <div className="empty-state">
              <IonIcon icon={alertCircleOutline} size="large" />
              <p>Nenhum item encontrado.</p>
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
        <IonGrid>
          <IonRow>
            <IonCol>
              <IonItem>
                <IonLabel>Nome da Ferramenta</IonLabel>
                <IonText style={{ color: '#6d6d6d' }}>{formData.nome} </IonText>
              </IonItem>

              <IonItem>
                <IonLabel position="stacked">Observação:</IonLabel>
                <IonTextarea name="observ" value={formData.observ} onIonChange={handleInputChange} />
              </IonItem>

              <IonItem>
                <IonLabel position="stacked">Visto por:</IonLabel>
                <IonTextarea
                  name="visto"
                  value={formData.visto}
                  onIonChange={handleInputChange}
                />
              </IonItem>

              {/* Seleção de Estado */}
              <IonItem>
                <IonLabel>Estado</IonLabel>
                <IonSelect
                  name="estado"
                  value={formData.estado} // Valor vindo do banco de dados
                  onIonChange={handleInputChange}
                >
                  <IonSelectOption value="Bom">Bom</IonSelectOption>
                  <IonSelectOption value="Regular">Regular</IonSelectOption>
                  <IonSelectOption value="Danificado">Danificado</IonSelectOption>
                  <IonSelectOption value="Faltando">Faltando</IonSelectOption>
                </IonSelect>
              </IonItem>

              <IonItem className='custom-item'>
                <IonLabel position="stacked">Quantidade</IonLabel>
                <IonInput
                  name="quantidade"
                  min="1"
                  value={formData.quantidade}
                  onIonChange={handleInputChange}
                  type="number"
                />
              </IonItem>

              {/* Campo extra para quantidade de itens danificados */}
              {(formData.estado === "Danificado" || formData.estado === "Faltando") && (
                <>
                  <IonItem className='custom-item'>
                    <IonLabel position="stacked">Quantidade Danificada e/ou Faltando</IonLabel>
                    <IonInput
                      type="number"
                      min={1}
                      max={parseInt(formData.quantidade) || 1} // Garante que o máximo é a quantidade total
                      value={quantidadeDanificada ?? ""}
                      onIonChange={(e) => {
                        const value = parseInt(e.detail.value!, 10);
                        if (!isNaN(value)) {
                          setQuantidadeDanificada(Math.min(Math.max(1, value), parseInt(formData.quantidade) || 1));
                        }
                      }}
                    />
                  </IonItem>

                  <IonItem>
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
                        <div className="image-container">
                          {selectedImage && (
                            <IonImg src={selectedImage} className="image-preview" />
                          )}
                        </div>
                      </IonCol>
                      {/* Exibe o componente de câmera quando showCamera for true */}
                      {showCamera && <CameraComponent onCapture={(image) => setSelectedImage(image)} onClose={() => setShowCamera(false)} />}
                    </IonRow>
                  </IonItem>
                </>
              )}
              <form onSubmit={handleSubmit}>
                <IonButton type="submit" className="custom-button-final" expand="full" color="primary">
                  Confirmar Devolução
                </IonButton>
              </form>
            </IonCol>
          </IonRow>
        </IonGrid>
      </IonContent>
    </IonSplitPane>
  );
};

export default AvDevId;
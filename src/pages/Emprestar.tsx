import { useEffect, useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import {
  IonSplitPane, IonCheckbox, IonToast, IonGrid, IonText,
  IonCol, IonRow, IonButtons, IonMenuButton, IonHeader, IonToolbar,
  IonTitle, IonContent, IonButton, IonLabel, IonSelect, IonIcon,
  IonSelectOption, IonItem, IonImg, IonSpinner
} from '@ionic/react';
import axios from 'axios';
import Menu from '../components/Menu';
import LogoutButton from '../components/LogoutButton';
import SaldoIcon from '../components/SaldoIcon';
import NotificationIcon from '../components/NotificationIcon';
import CartButton from '../components/CardButton';
import BlockedStatus from '../components/BlockedStatus';
import TaxaStatus from '../components/TaxaStatus';
import './Emprestar.css';
import { checkmarkCircleOutline, alertCircleOutline, banOutline } from 'ionicons/icons'; // Importando o ícone diretamente
import moment from 'moment';

const Emprestar: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [ferramenta, setFerramenta] = useState<any>(null);
  const [diasAdicionais, setDiasAdicionais] = useState(0);
  const [dataDevolucao, setDataDevolucao] = useState("");
  const [concordaRegras, setConcordaRegras] = useState<boolean>(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [precisaMaisTempo, setPrecisaMaisTempo] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const queryParams = new URLSearchParams(location.search);
  const quantidade = queryParams.get('quantidade') || '1'; // Valor padrão é 1
  // Converta a quantidade para número
  const quantidadeNumerica = parseInt(quantidade, 10);
  const token = localStorage.getItem('token');
  const history = useHistory();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [taxaStatus, setTaxaStatus] = useState({
    taxaPaga: false, // Indica se a taxa está paga
    diasRestantes: 0, // Quantidade de dias restantes
  });
  const [isBlocked, setIsBlocked] = useState(false);


  const fetchDetalhes = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(`/api/ferramenta/${id}`);
      setFerramenta(response.data);
    } catch (error) {
      console.error('Erro ao buscar detalhes da ferramenta:', error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchDetalhes();
  }, [id]);

  useEffect(() => {
    calcularDataDevolucao();
  }, [diasAdicionais]);
  const calcularDataDevolucao = () => {
    const hoje = new Date();
    const dataDevolucao = new Date(hoje);
    dataDevolucao.setDate(hoje.getDate() + 7 + diasAdicionais);
    const dia = String(dataDevolucao.getDate()).padStart(2, "0");
    const mes = String(dataDevolucao.getMonth() + 1).padStart(2, "0");
    const ano = dataDevolucao.getFullYear();
    setDataDevolucao(`${dia}/${mes}/${ano}`);
  };

  const fetchBlockedStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      if (!token) return;

      // Busca o ID do usuário
      const response = await axios.get('/api/user', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const userId = response.data.id;

      if (userId) {
        // Verifica o status de bloqueio
        const bloqueioResponse = await axios.get(`/api/usuario/${userId}/status-bloqueio`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setIsBlocked(bloqueioResponse.data.bloqueado);

        // Verifica o status da taxa
        const taxaResponse = await axios.get(`/api/taxa-status/${userId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setTaxaStatus(taxaResponse.data);
      }
    } catch (error) {
      console.error('Erro ao verificar status de bloqueio:', error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchBlockedStatus();
  }, []);

  const dataFormatada = moment(dataDevolucao, 'DD/MM/YYYY').format('YYYY-MM-DD');

  const handleConfirmarEmprestimo = async () => {
    if (!concordaRegras) {
      alert("Você precisa concordar com as regras de devolução.");
      return;
    }

    try {
      const response2 = await axios.get('/api/user', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const usuarioId = response2.data.id;
      const usuarioNome = response2.data.nome;
      const response = await axios.post(
        `/api/send-notif-emprestimo`,
        {
          usuario_id: usuarioId,
          nome_usuario: usuarioNome,
          nome_ferramenta: ferramenta.nome,
          ferramentaId: ferramenta.id_ferramenta,
          quantidade,
          dataFormatada,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 200) {
        setShowSuccessToast(true);
        setTimeout(() => {
          history.push('/');
        }, 2000);
      }
      console.log(response.data);
    } catch (error) {
      console.error('Erro ao confirmar empréstimo:', error);
    }
  };

  return (
    <IonSplitPane contentId="main">
      <Menu />
      <IonContent className='emprestar-content'>
        <IonToast
          isOpen={showSuccessToast}
          onDidDismiss={() => setShowSuccessToast(false)}
          message="Empréstimo solicitado com sucesso!"
          duration={2000}
          header={'Sucesso'}
          color="success"
          position="bottom"
          icon={checkmarkCircleOutline} // Ícone (opcional)
        />
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            {/* Container scrollável para os botões */}
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle className="welcome-title">Confirmar Empréstimo</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  <BlockedStatus />
                  <TaxaStatus />
                  <NotificationIcon />
                  <SaldoIcon />
                  <CartButton />
                  <LogoutButton />
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
        </IonHeader>
        <IonRow style={{ alignItems: 'center', justifyContent: 'center' }}>
          {loading && (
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
                  onClick={fetchDetalhes}
                  fill="solid"
                  color="primary"
                  className="retry-button"
                >
                  Tentar novamente
                </IonButton>
              </div>
            </div>
          )}

          {!loading && !error && ferramenta && ferramenta.length === 0 && (
            <div className="empty-state">
              <IonIcon icon={alertCircleOutline} size="large" />
              <p>Nenhuma ferramenta encontrada.</p>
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
        <IonGrid className='custom-grid26'>
          {ferramenta && (
            <IonRow className='custom-row26'>
              <IonCol sizeMd="5">
                <IonItem>
                  <IonText>
                    <h2>Informações do Item</h2>
                  </IonText>
                </IonItem>
                <IonItem className='teste34'>
                  <IonCol sizeMd="8" sizeXs='12' className="image-col">
                    <div className="image-container36">
                      <IonImg src={ferramenta.foto} className="image-preview36" />
                    </div>
                  </IonCol>
                </IonItem>
                <IonItem>
                  <IonText>
                    <p><strong>Nome:</strong> {ferramenta.nome}</p>
                  </IonText>
                </IonItem>
                <IonItem>
                  <IonText>
                    <p><strong>Quantidade:</strong> {quantidadeNumerica}</p>
                  </IonText>
                </IonItem>
                <IonItem>
                  <IonText>
                    <p>
                      <strong>Data de Devolução:</strong>{" "}
                      <span className={diasAdicionais > 0 ? "data-destacada" : ""}>
                        {dataDevolucao}
                      </span>
                    </p>
                  </IonText>
                </IonItem>
                <IonItem>
                  <IonLabel className="regras-label">Precisa de mais tempo? (opcional)</IonLabel>
                  <IonCheckbox
                    checked={precisaMaisTempo}
                    className='teste35'
                    onIonChange={(e) => {
                      setPrecisaMaisTempo(e.detail.checked);
                      if (!e.detail.checked) {
                        // Se a caixinha for desmarcada, reseta a data para o padrão
                        setDiasAdicionais(0);
                        calcularDataDevolucao(); // Força o cálculo da data padrão
                      }
                    }}
                  />
                </IonItem>

                {precisaMaisTempo && (
                  <>
                    <IonItem>
                      <IonLabel>Dias adicionais</IonLabel>
                      <IonSelect
                        value={diasAdicionais}
                        placeholder="Selecione"
                        onIonChange={(e) => setDiasAdicionais(e.detail.value)}
                      >
                        <IonSelectOption value={1}>1 dia</IonSelectOption>
                        <IonSelectOption value={2}>2 dias</IonSelectOption>
                        <IonSelectOption value={3}>3 dias</IonSelectOption>
                        <IonSelectOption value={4}>4 dias</IonSelectOption>
                        <IonSelectOption value={5}>5 dias</IonSelectOption>
                        <IonSelectOption value={6}>6 dias</IonSelectOption>
                        <IonSelectOption value={7}>7 dias</IonSelectOption>
                      </IonSelect>
                    </IonItem>
                  </>
                )}
              </IonCol>

              <IonCol sizeMd="6" className='tafarel'>
                <IonItem>
                  <IonText>
                    <h2>Regras de Devolução</h2>
                  </IonText>
                </IonItem>
                <IonItem>
                  <IonText style={{ marginLeft: '-10px' }}>
                    <ul>
                      <li>Devolver o(s) item(ns) no prazo estipulado.</li>
                      <li>Manter o(s) item(ns) em boas condições.</li>
                      <li>Em caso de atraso, poderá sofrer um bloqueio temporário além da multa por atraso.</li>
                      <li>Em caso de danificação, deverá pagar o conserto e em casos graves o valor completo do produto.</li>
                    </ul>
                  </IonText>
                </IonItem>
                <IonItem className='regras-label2'>
                  <IonCheckbox
                    checked={concordaRegras}
                    onIonChange={(e) => setConcordaRegras(e.detail.checked)}
                    style={{ marginLeft: '' }}
                    className='teste35'
                  />
                  <IonText className='teste34' style={{ marginLeft: '10px' }}>
                    Ao marcar esta caixinha, estou de acordo com as regras citadas acima.
                  </IonText>
                </IonItem>
                {(isBlocked || taxaStatus.diasRestantes <= 0) ? (
                  <div style={{
                    color: 'red', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: '#1e1e1e', marginTop: '4px', width: '200px', height: '30px', marginLeft: 'auto', marginRight: 'auto'
                  }}>
                    <IonIcon icon={banOutline} size="small" color="red" style={{ marginTop: '-2px' }} />
                    <span style={{ marginLeft: '5px', marginRight: '5px', marginTop: '0px' }}>Função Bloqueada</span>
                    <IonIcon icon={banOutline} size="small" color="red" style={{ marginTop: '0px' }} />
                  </div>

                ) : (
                  <IonButton onClick={handleConfirmarEmprestimo} className='custom-button-final' expand="block" color="primary">
                    Confirmar Empréstimo
                  </IonButton>
                )}
              </IonCol>
            </IonRow>
          )}
        </IonGrid>
      </IonContent>
    </IonSplitPane>
  );
};

export default Emprestar;
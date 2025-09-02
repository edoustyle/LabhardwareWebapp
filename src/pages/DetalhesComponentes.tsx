import React, { useState, useEffect } from 'react';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton,
  IonMenuButton, IonLabel, IonItem, IonList, IonImg, IonGrid, IonSpinner,
  IonRow, IonCol, IonSplitPane, IonBadge, IonIcon
} from '@ionic/react';
import { useParams, useHistory } from 'react-router-dom';
import axios from 'axios';
import MenuAdm from '../components/MenuAdm';
import './DetalhesNotificacao.css';
import LogoutButton from '../components/LogoutButton';
import NotificationIcon from '../components/NotificationIcon';
import { hardwareChipOutline, cashOutline, timeOutline, checkmarkDoneOutline, alertCircleOutline } from 'ionicons/icons';

interface Ferramenta {
  id_ferramenta: number;
  nome: string;
  descricao: string;
  preco: number;
  quantidade_total: number;
  foto: string;
  data_cadastro: number;
  categoria: string;
}
interface Venda {
  id_venda: number;
  valor_total: number;
  data_venda: string;
  quantidade: number;
  id_usuario: number;
  nome_usuario: string;
  foto_usuario: string;
}
interface Emprestimo {
  id_emprestimo: number;
  id_usuario: number;
  nome_usuario: string;
  foto_usuario: string;
  data_emprestimo: number;
  data_devolucao: number;
  status: string; // 'pendente', 'aceito', 'recusado', 'devolvido'
  estado: string;
  quantidade: number;
  visto: string;
  observ: string;
}

const DetalhesComponentes: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [ferramenta, setFerramenta] = useState<Ferramenta | null>(null);
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [emprestimos, setEmprestimos] = useState<Emprestimo[]>([]);
  const history = useHistory();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');

  const fetchFerramenta = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setLoading(true);
      setError(null);
      const headers = { Authorization: `Bearer ${token}` };

      // Dispara todas as requisições em paralelo
      const [ferramentaRes, vendasRes, emprestimosRes] = await Promise.allSettled([
        axios.get(`/api/ferramenta/${id}`, { headers }),
        axios.get(`/api/ferramenta/${id}/vendas`, { headers }),
        axios.get(`/api/ferramenta/${id}/emprestimos`, { headers })
      ]);

      // Verifica cada resposta individualmente e define os estados
      if (ferramentaRes.status === "fulfilled") setFerramenta(ferramentaRes.value.data);
      if (vendasRes.status === "fulfilled") setVendas(vendasRes.value.data);
      if (emprestimosRes.status === "fulfilled") setEmprestimos(emprestimosRes.value.data);

    } catch (error) {
      console.error("Erro ao buscar informações da ferramenta:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFerramenta();
  }, [id]);

  const getStatusBadge = (status: string) => {
    const safeStatus = (status || '').toLowerCase();
    switch (safeStatus) {
      case 'pendente':
        return <IonBadge color="warning"><IonIcon icon={timeOutline} /> {status}</IonBadge>;
      case 'devolvido':
        return <IonBadge color="success"><IonIcon icon={checkmarkDoneOutline} /> {status}</IonBadge>;
      case 'atrasado':
        return <IonBadge color="danger">{status}</IonBadge>;
      case null:
        return <IonBadge color="medium">Sem Status</IonBadge>;
      default:
        return <IonBadge>{status}</IonBadge>;
    }
  };

  return (
    <IonSplitPane>
      <MenuAdm />
      <IonContent className="home-page-content">
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle className="welcome-title">Detalhes da Ferramenta</IonTitle>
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
          {/* Exibe mensagem quando não há ferramentas encontradas */}
          {!loading && !error && ferramenta && [ferramenta].length === 0 && (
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
          {/* Informações da Ferramenta */}
          {ferramenta && (
            <>
              <IonRow>
                <IonCol>
                  <IonItem>
                    <IonImg src={ferramenta.foto} className="imagem-ferramenta" />
                    <IonLabel>
                      <h2>{ferramenta.nome}</h2>
                      <p>{ferramenta.descricao}</p>
                      <p>Categoria: {ferramenta.categoria}</p>
                      <p>Preço: R$ {ferramenta.preco}</p>
                      <p>Quantidade total: {ferramenta.quantidade_total}</p>
                    </IonLabel>
                  </IonItem>
                </IonCol>
              </IonRow>
              {/* Histórico de Vendas */}
              <IonRow>
                <IonCol>
                  <h3><IonIcon icon={cashOutline} /> Histórico de Vendas ({vendas.length})</h3>
                  {vendas.length === 0 ? (
                    <IonItem>
                      <IonLabel>Nenhuma venda registrada para esta ferramenta</IonLabel>
                    </IonItem>
                  ) : (
                    <IonList>
                      {vendas.map((venda) => (
                        <IonItem key={venda.id_venda}>
                          <IonImg src={venda.foto_usuario} className="imagem-ferramenta" />
                          <IonLabel>
                            <h2>Comprador: {venda.nome_usuario}</h2>
                            <p>Quantidade: {venda.quantidade}</p>
                            <p>Valor total: R$ {venda.valor_total}</p>
                            <p>Data: {new Date(venda.data_venda).toLocaleString()}</p>
                          </IonLabel>
                        </IonItem>
                      ))}
                    </IonList>
                  )}
                </IonCol>
              </IonRow>
              {/* Histórico de Empréstimos */}
              <IonRow>
                <IonCol>
                  <h3><IonIcon icon={hardwareChipOutline} /> Histórico de Empréstimos ({emprestimos.length})</h3>
                  {emprestimos.length === 0 ? (
                    <IonItem>
                      <IonLabel>Nenhum empréstimo registrado para esta ferramenta</IonLabel>
                    </IonItem>
                  ) : (
                    <IonList>
                      {emprestimos.map((emprestimo) => (
                        <IonItem key={emprestimo.id_emprestimo}>
                          <IonImg src={emprestimo.foto_usuario} className="imagem-ferramenta" />
                          <IonLabel>
                            <h2>Usuário: {emprestimo.nome_usuario}</h2>
                            <p>Quantidade: {emprestimo.quantidade}</p>
                            {emprestimo.status.toLowerCase() === 'devolvido' ? (
                              <>
                                <p>Retirado em: {new Date(emprestimo.data_emprestimo).toLocaleDateString()} às {new Date(emprestimo.data_emprestimo).toLocaleTimeString()}</p>
                                <p>Devolvido em: {new Date(emprestimo.data_devolucao).toLocaleDateString()} às {new Date(emprestimo.data_devolucao).toLocaleTimeString()}</p>
                                <p>Estado: {getStatusBadge(emprestimo.status)}</p>
                                {console.log(emprestimo.status)}
                                <p>Inspecionado por: {emprestimo.visto}</p>
                                <p>Observação: {emprestimo.observ || 'Nenhuma'}</p>
                              </>
                            ) : (
                              <>
                                <p>Retirado em: {new Date(emprestimo.data_emprestimo).toLocaleDateString()} às {new Date(emprestimo.data_emprestimo).toLocaleTimeString()}</p>
                                <p>Data prevista para devolução: {new Date(emprestimo.data_devolucao).toLocaleDateString()}</p>
                                <p>Estado: {getStatusBadge(emprestimo.status)}</p>
                              </>
                            )}
                          </IonLabel>
                        </IonItem>
                      ))}
                    </IonList>
                  )}
                </IonCol>
              </IonRow>
            </>
          )}
        </IonGrid>
      </IonContent>
    </IonSplitPane>
  );
};

export default DetalhesComponentes;
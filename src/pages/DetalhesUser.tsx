import React, { useState, useEffect } from 'react';
import {
  IonContent, IonHeader, IonToolbar, IonTitle, IonButtons,
  IonMenuButton, IonBadge, IonIcon, IonLabel, IonItem, IonList, IonButton,
  IonImg, IonGrid, IonRow, IonCol, IonSplitPane, IonSpinner
} from '@ionic/react';
import { useParams, useHistory } from 'react-router-dom';
import axios from 'axios';
import MenuAdm from '../components/MenuAdm';
import './DetalhesNotificacao.css';
import LogoutButton from '../components/LogoutButton';
import NotificationIcon from '../components/NotificationIcon';
import {
  hardwareChipOutline, cashOutline, timeOutline, checkmarkDoneOutline,
  banOutline, closeOutline, alertCircleOutline
} from 'ionicons/icons';

interface Usuario {
  id_usuario: number;
  nome: string;
  email: string;
  celular: string;
  matricula: string;
  data_cadastro: number;
  saldo: number;
  foto: string;
}
interface Transacao {
  id_venda: number;
  valor_total: number;
  data_venda: string;
  quantidade: number;
  id_ferramenta: number;
  foto_ferramenta: string;
  nome_ferramenta: string;
}
interface Emprestimo {
  nome_ferramenta: string;
  foto_ferramenta: string;
  id_emprestimo: number;
  id_ferramenta: number;
  data_emprestimo: number;
  data_devolucao: number;
  status: string; // 'pendente', 'aceito', 'recusado', 'devolvido'
  estado: string;
  quantidade: number;
  visto: string;
  observ: string;
}
interface SolicitacaoSaldo {
  id_pedido: number;
  valor: number;
  status: string; // 'pendente', 'aceito', 'recusado'
  data_pedido: number;
}
interface Bloqueios {
  id: number;
  usuario_id: number | null;
  data_bloqueio: number;
  motivo: string;
  multa: number | null;
  data_desbloqueio: number | null;
  bloqueado: boolean;
}

const DetalhesUser: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [emprestimos, setEmprestimos] = useState<Emprestimo[]>([]);
  const [solicitacoesSaldo, setSolicitacoesSaldo] = useState<SolicitacaoSaldo[]>([]);
  const [bloqueios, setBloqueios] = useState<Bloqueios[]>([]);
  const history = useHistory();
  const [user_foto, setUserFoto] = useState<string>(''); // Inicializado com string vazia
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>(''); // Termo de pesquisa

  const fetchUsuario = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setLoading(true);
      setError(null);
      const headers = { Authorization: `Bearer ${token}` };

      // Dispara todas as requisições em paralelo
      const [usuarioRes, fotoRes, transacoesRes,
        emprestimosRes, saldoRes, bloqueiosRes] = await Promise.allSettled([
          axios.get(`/api/get-user/${id}`, { headers }),
          axios.get(`/api/foto_user/${id}`),
          axios.get(`/api/usuario/${id}/transacoes`, { headers }),
          axios.get(`/api/usuario/${id}/emprestimos`, { headers }),
          axios.get(`/api/usuario/${id}/solicitacoes-saldo`, { headers }),
          axios.get(`/api/usuario/${id}/bloqueios`, { headers })
        ]);

      // Verifica cada resposta individualmente e define os estados apenas se forem bem-sucedidas
      if (usuarioRes.status === "fulfilled") setUsuario(usuarioRes.value.data);
      if (fotoRes.status === "fulfilled") setUserFoto(fotoRes.value.data.foto);
      if (transacoesRes.status === "fulfilled") setTransacoes(transacoesRes.value.data);
      if (emprestimosRes.status === "fulfilled") setEmprestimos(emprestimosRes.value.data);
      if (saldoRes.status === "fulfilled") setSolicitacoesSaldo(saldoRes.value.data);
      if (bloqueiosRes.status === "fulfilled") setBloqueios(bloqueiosRes.value.data);

    } catch (error) {
      console.error("Erro ao buscar informações do usuário:", error);
      setError('Falha ao carregar dados do usuário');
    }
    finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchUsuario();
  }, [id]);

  const getStatusBadge = (status: string) => {
    const safeStatus = (status || '').toLowerCase();
    switch (safeStatus) {
      case 'pendente':
        return <IonBadge color="warning"><IonIcon icon={timeOutline} /> {status}</IonBadge>;
      case 'danificado':
        return <IonBadge color="danger">Danificado</IonBadge>;
      case 'devolvido':
        return <IonBadge color="success"><IonIcon icon={checkmarkDoneOutline} /> {status}</IonBadge>;
      case 'bom':
        return <IonBadge color="success">{status}</IonBadge>;
      case 'aceito':
        return <IonBadge color="success"><IonIcon icon={checkmarkDoneOutline} /> {status}</IonBadge>;
      case 'recusado':
        return <IonBadge color="danger"><IonIcon icon={closeOutline} /> {status}</IonBadge>;
      case 'atrasado':
        return <IonBadge color="danger">Atrasado</IonBadge>;
      case null:
        return <IonBadge color="medium">Sem Status</IonBadge>;
      default:
        return <IonBadge>{status}</IonBadge>;
    }
  };

  if (usuario) {
    const timestampString = usuario.data_cadastro; // Suponha que seja algo como "1633046400" (em segundos)
    const timestampNumber = Number(timestampString); // Converte a string para número (timestamp em segundos)
    const data = new Date(timestampNumber * 1000); // Converte para milissegundos
  }

  return (
    <IonSplitPane>
      <MenuAdm />
      <IonContent className="home-page-content">
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            {/* Container scrollável para os botões */}
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle className="welcome-title">Detalhes do Usuário</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  <NotificationIcon />
                  <LogoutButton />
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
        </IonHeader>
        <IonRow style={{ alignItems: 'center', justifyContent: 'center' }}>
          {(loading || !usuario) && (
            <div className="loading-overlay">
              <div className="loading-content">
                <IonSpinner name="crescent" />
                <p>Carregando usuário...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="error-overlay">
              <div className="error-content">
                <p>{error}</p>
                <IonButton
                  onClick={fetchUsuario}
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
          {!loading && !error && usuario && [usuario].length === 0 && (
            <div className="empty-state">
              <IonIcon icon={alertCircleOutline} size="large" />
              <p>Detalhes do usuário não encontrados.</p>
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
        {usuario && (
          <IonGrid>
            {/* Informações do Usuário */}
            <IonRow>
              <IonCol>
                <IonItem>
                  <IonImg src={user_foto} className="imagem-ferramenta" />
                  <IonLabel>
                    <h2>{usuario.nome}</h2>
                    <p>Email: {usuario.email}</p>
                    <p>Celular: {usuario.celular}</p>
                    <p>Matrícula: {usuario.matricula}</p>
                    <p>Data de Cadastro: {new Date(usuario.data_cadastro).toLocaleDateString()} às {new Date(usuario.data_cadastro).toLocaleTimeString('pt-BR')}</p>
                    <p>Saldo: R$ {usuario.saldo}</p>
                  </IonLabel>
                </IonItem>
              </IonCol>
            </IonRow>
            {/* Histórico de Solicitações de Saldo */}
            <IonRow>
              <IonCol>
                <h3><IonIcon icon={banOutline} /> Histórico de Bloqueio ({bloqueios.length})</h3>
                <IonList>
                  {bloqueios.map((bloqueio) => (
                    <IonItem key={bloqueio.id}>
                      <IonLabel>
                        {bloqueio.multa === null ? (
                          <p>Tempo: <IonBadge color="danger">Indeterminado</IonBadge></p>
                        ) : (
                          <p>Multa: <IonBadge>R${bloqueio.multa}</IonBadge></p>
                        )}
                        <p>Motivo: {bloqueio.motivo}</p>
                        <p>Data Bloqueio: {new Date(bloqueio.data_bloqueio).toLocaleDateString()}</p>
                      </IonLabel>
                    </IonItem>
                  ))}
                </IonList>
              </IonCol>
            </IonRow>
            {/* Histórico de Transações */}
            <IonRow>
              <IonCol>
                <h3><IonIcon icon={cashOutline} /> Histórico de Vendas ({transacoes.length})</h3>
                <IonList>
                  {transacoes.map((transacao) => (
                    <IonItem key={transacao.id_venda}>
                      <IonImg src={transacao.foto_ferramenta} className="imagem-ferramenta" />
                      <IonLabel>
                        <h2>Ferramenta: {transacao.nome_ferramenta}</h2>
                        <p>Quantidade: {transacao.quantidade}</p>
                        <p>Valor: R$ {transacao.valor_total}</p>
                        <p>Data Compra: {new Date(transacao.data_venda).toLocaleString()} </p>
                      </IonLabel>
                    </IonItem>
                  ))}
                </IonList>
              </IonCol>
            </IonRow>
            {/* Histórico de Empréstimos */}
            <IonRow>
              <IonCol>
                <h3><IonIcon icon={hardwareChipOutline} /> Histórico de Empréstimos ({emprestimos.length})</h3>
                <IonList>
                  {emprestimos.map((emprestimo) => (
                    <IonItem key={emprestimo.id_emprestimo}>
                      <IonImg src={emprestimo.foto_ferramenta} className="imagem-ferramenta" />
                      <IonLabel>
                        {emprestimo.status === 'Devolvido' ? (
                          <>
                            <p>Nome Ferramenta: {emprestimo.nome_ferramenta}</p>
                            <p>Retirado dia: {new Date(emprestimo.data_emprestimo).toLocaleDateString('pt-BR')} às {new Date(emprestimo.data_emprestimo).toLocaleTimeString('pt-BR')}</p>
                            <p>Devolvido dia: {new Date(emprestimo.data_devolucao).toLocaleDateString('pt-BR')} às {new Date(emprestimo.data_devolucao).toLocaleTimeString('pt-BR')}</p>
                            <p>Situação: {getStatusBadge(emprestimo.status)}</p>
                            <p>Inspecionado por: {emprestimo.visto}</p>
                            <p>Observação: {emprestimo.observ || 'Nenhuma'}</p>
                            <p>Estado: {getStatusBadge(emprestimo.estado)}</p>
                          </>
                        ) : (
                          <>
                            <p>Nome Ferramenta: {emprestimo.nome_ferramenta}</p>
                            <p>Retirado dia: {new Date(emprestimo.data_devolucao).toLocaleDateString('pt-BR')} às {new Date(emprestimo.data_devolucao).toLocaleTimeString('pt-BR')}</p>
                            <p>Data de devolução: {emprestimo.data_devolucao}</p>
                            <p>Situação: {getStatusBadge(emprestimo.status)}</p>
                          </>
                        )}
                      </IonLabel>
                    </IonItem>
                  ))}
                </IonList>
              </IonCol>
            </IonRow>
            {/* Histórico de Solicitações de Saldo */}
            <IonRow>
              <IonCol>
                <h3><IonIcon icon={cashOutline} /> Histórico de Solicitações de Saldo ({solicitacoesSaldo.length})</h3>
                <IonList>
                  {solicitacoesSaldo.map((solicitacao) => (
                    <IonItem key={solicitacao.id_pedido}>
                      <IonLabel>
                        <p>Valor: R${solicitacao.valor}</p>
                        <p>Status: {getStatusBadge(solicitacao.status)}</p>
                        <p>Data: {new Date(solicitacao.data_pedido).toLocaleDateString()}</p>
                      </IonLabel>
                    </IonItem>
                  ))}
                </IonList>
              </IonCol>
            </IonRow>
          </IonGrid>
        )}
      </IonContent>
    </IonSplitPane>
  );
};

export default DetalhesUser;
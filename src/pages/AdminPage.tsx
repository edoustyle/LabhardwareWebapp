import {
  IonButtons, IonContent, IonHeader, IonMenuButton,
  IonTitle, IonToolbar, IonSplitPane, IonGrid,
  IonRow, IonCol, IonCard, IonCardHeader,
  IonCardSubtitle, IonCardTitle, IonCardContent,
  IonImg, IonButton, IonIcon, IonBadge, IonSpinner,
  IonLabel
} from '@ionic/react';
import {
  timeOutline, list, people,
  lockClosedOutline, shieldCheckmark, hammerOutline
} from 'ionicons/icons';
import { useParams } from 'react-router';
import './AdminPage.css';
import MenuAdm from '../components/MenuAdm';
import NotificationIcon from '../components/NotificationIcon';
import LogoutButton from '../components/LogoutButton';
import LabHome from '../images/ChatGPT Image 7_04_2025, 16_35_21.png';
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Admin: React.FC = () => {
  // Estados para cada métrica
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState({
    itensEmprestados: 0,
    pedidosPendentes: {
      total: 0,
      fundos: 0,
      emprestimo: 0
    },
    bloqueiosAtivos: {
      usuarios: 0,
      ferramentas: 0
    }
  });

  // Função para buscar todos os dados
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Faz todas as requisições em paralelo
      const [
        itensEmprestados,
        pedidosPendentes,
        bloqueiosAtivos
      ] = await Promise.all([
        axios.get('/api/itens-emprestados'),
        axios.get('/api/pedidos-pendentes'),
        axios.get('/api/bloqueios-ativos')
      ]);

      setMetrics({
        itensEmprestados: itensEmprestados.data.total_itens || 0,
        pedidosPendentes: {
          total: pedidosPendentes.data.total_geral || 0,
          fundos: pedidosPendentes.data.pedidos_fundos || 0,
          emprestimo: pedidosPendentes.data.pedidos_emprestimo || 0
        },
        bloqueiosAtivos: {
          usuarios: bloqueiosAtivos.data.total_usuarios_bloqueados || 0,
          ferramentas: bloqueiosAtivos.data.total_ferramentas_bloqueadas || 0
        }
      });

    } catch (err) {
      console.error('Erro ao buscar dados:', err);
      setError('Falha ao carregar dados do dashboard');
    } finally {
      setLoading(false);
    }
  };

  // Dispara a busca quando o componente monta
  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Se estiver carregando
  if (loading) {
    return (
      <div className="loading-spinner">
        <p>Carregando dados...<IonSpinner name="crescent" /></p>
      </div>
    );
  }

  // Se ocorrer erro
  if (error) {
    return (
      <div className="error-message">
        <p>{error}</p>
        <IonButton onClick={fetchDashboardData}>Tentar novamente</IonButton>
      </div>
    );
  }

  return (
    <IonSplitPane contentId="main">
      <MenuAdm />
      <IonContent className="admin-page-content">
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            {/* Container scrollável para os botões */}
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle className="welcome-title">Página Principal</IonTitle>
                <IonButtons slot="end" className="scrollable-buttons">
                  <NotificationIcon />
                  <LogoutButton />
                </IonButtons>
              </div>
            </div>
          </IonToolbar>
        </IonHeader>
        {/* Conteúdo Principal */}
        <div className="main-content">
          {/* Banner de Boas-Vindas */}
          <IonGrid className="welcome-banner">
            <IonRow className="ion-align-items-center">
              <IonCol size="12" sizeMd="6">
                <h1>Bem-vindo Administrador ao Laboratório de Hardware</h1>
                <p className="lead">
                  Aqui você tem o total controle sobre o inventário.
                </p>
              </IonCol>
              <IonCol size="12" sizeMd="6" className="ion-text-center">
                <IonImg
                  src={LabHome}
                  alt="Laboratório de Hardware"
                  className="welcome-image"
                />
              </IonCol>
            </IonRow>
          </IonGrid>

          {/* Banner de Status */}
          <IonGrid className="status-banner">
            <IonRow>
              <IonCol size="12" sizeMd="4">
                <IonCard className="status-card">
                  <IonCardHeader>
                    <IonBadge color="success">
                      <IonIcon icon={hammerOutline}
                        className="metric-icon" /> {metrics.itensEmprestados}
                    </IonBadge>
                  </IonCardHeader>
                  <IonCardTitle>
                    <IonIcon icon={hammerOutline}
                      className="metric-icon" />
                    {metrics.itensEmprestados > 1 ? (
                      ` Itens Emprestados`
                    ) : metrics.itensEmprestados === 1 ? (
                      " 1 Item Emprestado"
                    ) : (
                      " Nenhum Item Emprestado"
                    )}
                  </IonCardTitle>
                  <IonCardContent>
                    <IonCardSubtitle>
                      Esse valor é referente à quantidade total
                      de itens que estão sendo emprestados.
                    </IonCardSubtitle>
                  </IonCardContent>
                  <IonButton fill="clear" routerLink="/historico-adm">
                    Gerenciar
                    <IonIcon slot="end" icon={shieldCheckmark} />
                  </IonButton>
                </IonCard>
              </IonCol>
              <IonCol size="12" sizeMd="4">
                <IonCard className="status-card">
                  <IonCardHeader>
                    <IonBadge color="warning">
                      <IonIcon icon={timeOutline}
                        className="metric-icon" />  {metrics.pedidosPendentes.total}
                    </IonBadge>
                  </IonCardHeader>
                  <IonCardTitle>
                    <IonIcon icon={timeOutline}
                      className="metric-icon" />
                    {metrics.pedidosPendentes.total > 1 ? (
                      ` Pedidos Pendentes: ${metrics.pedidosPendentes.total}`
                    ) : metrics.pedidosPendentes.total === 1 ? (
                      " 1 Pedido Pendente"
                    ) : (
                      " Nenhum Pedido Pendente"
                    )}
                  </IonCardTitle>
                  <IonCardContent>
                    <IonCardSubtitle>Saldo: {metrics.pedidosPendentes.fundos}</IonCardSubtitle>
                    <IonCardSubtitle>Empréstimo(s): {metrics.pedidosPendentes.emprestimo}</IonCardSubtitle>
                  </IonCardContent>
                  <IonButton fill="clear" routerLink="/notificacoes">
                    Avaliar
                    <IonIcon slot="end" icon={list} />
                  </IonButton>
                </IonCard>
              </IonCol>
              <IonCol size="12" sizeMd="4">
                <IonCard className="status-card">
                  <IonCardHeader>
                    <IonBadge color="danger">
                      <div className="badge-content">
                        <IonIcon icon={lockClosedOutline}
                          className="metric-icon" /> {metrics.bloqueiosAtivos.usuarios
                          + metrics.bloqueiosAtivos.ferramentas} 
                      </div>
                    </IonBadge>
                  </IonCardHeader>
                  <IonCardTitle>
                    <IonIcon icon={lockClosedOutline}
                      className="metric-icon" />
                    {metrics.bloqueiosAtivos.usuarios
                      + metrics.bloqueiosAtivos.ferramentas > 1 ? (
                      ` Bloqueios: ${metrics.bloqueiosAtivos.usuarios
                      + metrics.bloqueiosAtivos.ferramentas}`
                    ) : metrics.bloqueiosAtivos.usuarios
                      + metrics.bloqueiosAtivos.ferramentas === 1 ? (
                      " 1 Bloqueio"
                    ) : (
                      " Nenhum Bloqueio"
                    )}
                  </IonCardTitle>
                  <IonCardContent>
                    <IonCardSubtitle>Usuário(s): {metrics.bloqueiosAtivos.usuarios}</IonCardSubtitle>
                    <IonCardSubtitle>Item(ns): {metrics.bloqueiosAtivos.ferramentas}</IonCardSubtitle>
                  </IonCardContent>
                  <IonButton fill="clear" routerLink="/usuarios">
                    Ver Detalhes
                    <IonIcon slot="end" icon={people} />
                  </IonButton>
                </IonCard>
              </IonCol>
            </IonRow>
          </IonGrid>
        </div>
      </IonContent>
    </IonSplitPane>
  );
};

export default Admin;
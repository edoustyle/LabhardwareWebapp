import {
  IonContent, IonIcon, IonItem, IonLabel, IonList, IonListHeader,
  IonMenu, IonMenuToggle, IonNote, IonAccordionGroup, IonAccordion,
  IonItemGroup, IonItemDivider } from '@ionic/react';
import { useLocation } from 'react-router-dom';
import {
  addOutline, documentOutline, createOutline, statsChartOutline,
  listOutline, peopleOutline, checkmarkDoneOutline, hammerOutline } from 'ionicons/icons';
import './MenuAdm.css';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { menuController } from '@ionic/core';
import Logo from "../images/Logo_Lab.png";

interface AppPage {
  url: string;
  iosIcon: string;
  mdIcon: string;
  title: string;
}

const managementPages: AppPage[] = [
  {
    title: 'Adicionar Novo Item',
    url: '/addferramenta',
    iosIcon: addOutline,
    mdIcon: addOutline
  },
  {
    title: 'Itens Cadastrados',
    url: '/ferramentas-cadastradas',
    iosIcon: createOutline,
    mdIcon: createOutline
  },
  {
    title: 'Avaliar Devolução',
    url: '/avaliardev',
    iosIcon: checkmarkDoneOutline,
    mdIcon: checkmarkDoneOutline
  }
];

const inventoryPages: AppPage[] = [
  {
    title: 'Estatísticas',
    url: '/estatisticas',
    iosIcon: statsChartOutline,
    mdIcon: statsChartOutline
  },
  {
    title: 'Empréstimos Pendentes/Atrasados',
    url: '/pendentes-atrasados',
    iosIcon: listOutline,
    mdIcon: listOutline
  },
  {
    title: 'Histórico de Uso do Inventário',
    url: '/historico-inventario',
    iosIcon: documentOutline,
    mdIcon: documentOutline
  },
  {
    title: 'Histórico dos Itens',
    url: '/historico-adm',
    iosIcon: hammerOutline,
    mdIcon: hammerOutline
  }
];

const userManagementPages: AppPage[] = [
  {
    title: 'Gerenciar os Usuários',
    url: '/usuarios',
    iosIcon: peopleOutline,
    mdIcon: peopleOutline
  }
];

const closeMenu = async () => {
  await menuController.close();
};

const MenuAdm: React.FC = () => {
  const location = useLocation();
  const [userData, setUserData] = useState({ nome: '', email: '' });
  const token = localStorage.getItem('token');

  useEffect(() => {
    async function fetchUserData() {
      try {
        const response = await axios.get('/api/user', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (response.data && response.data.nome && response.data.email) {
          const { nome, email } = response.data;
          setUserData({ nome, email });
        } else {
          console.error("Dados do usuário não encontrados.");
        }
      } catch (error:any) {
        if (error.response && error.response.status === 403) {
          alert('Sua sessão expirou. Faça login novamente.');
          // Redireciona para a tela de login
          window.location.href = '/login';
        }
        else{ 
          console.error('Error fetching user data', error);
        }
      }
    }
    fetchUserData();
  }, []);

  const renderAppPages = (pages: AppPage[]) => {
    return pages.map((appPage, index) => (
      <IonMenuToggle key={index} autoHide={false}>
        <IonItem
          className={location.pathname === appPage.url ? 'selected' : ''}
          routerLink={appPage.url}
          routerDirection="none"
          lines="none"
          detail={false}
        >
          <IonIcon aria-hidden="true" slot="start" ios={appPage.iosIcon} md={appPage.mdIcon} />
          <IonLabel>{appPage.title}</IonLabel>
        </IonItem>
      </IonMenuToggle>
    ));
  };
  
  return (
    <IonMenu contentId="main" type="overlay">
      <IonContent>
        <IonList id="inbox-list">
          <IonItem button routerLink="/adminpage" lines="none">
            <img src={Logo} alt="Logo" className="logo-icon" />
            <IonLabel>
              <h2><b>{userData.nome || 'Nome não disponível'}</b></h2>
              <p>{userData.email || 'email não disponível'}</p>
            </IonLabel>
          </IonItem>
          <IonAccordionGroup>
            <IonAccordion value="management">
              <IonItem slot="header">
                <IonLabel>Gerenciamento de Itens</IonLabel>
              </IonItem>
              <IonItemGroup slot="content">{renderAppPages(managementPages)} </IonItemGroup>
            </IonAccordion>
            <IonAccordion value="inventory">
              <IonItem slot="header">
                <IonLabel>Uso do Inventário</IonLabel>
              </IonItem>
              <IonItemGroup slot="content">{renderAppPages(inventoryPages)}</IonItemGroup>
            </IonAccordion>
            <IonAccordion value="userManagement">
              <IonItem slot="header">
                <IonLabel>Gerenciamento de Usuário</IonLabel>
              </IonItem>
              <IonItemGroup slot="content">{renderAppPages(userManagementPages)}</IonItemGroup>
            </IonAccordion>
          </IonAccordionGroup>
        </IonList>
      </IonContent>
    </IonMenu>
  );
};

export default MenuAdm;
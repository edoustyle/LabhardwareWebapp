import { IonContent, IonIcon, IonItem, IonLabel, IonList,
  IonListHeader, IonMenu, IonMenuToggle, IonNote,} from '@ionic/react';
import { useLocation } from 'react-router-dom';
import { hammerOutline, documentOutline, personOutline } from 'ionicons/icons'; // Ícones para as novas páginas
import './Menu.css';
import { useState, useEffect } from 'react';
import axios from 'axios';
import Logo from "../images/Logo_Lab.png";

interface AppPage {
  url: string;
  iosIcon: string;
  mdIcon: string;
  title: string;
}

const appPages: AppPage[] = [
  {
    title: 'Todos os Itens',
    url: '/ferramentas',
    iosIcon: hammerOutline,
    mdIcon: hammerOutline
  },
  {
    title: 'Meu Histórico',
    url: '/historico',
    iosIcon: documentOutline,
    mdIcon: documentOutline
  },
  {
    title: 'Meus Dados',
    url: '/perfil',
    iosIcon: personOutline,
    mdIcon: personOutline
  }
];

const Menu: React.FC = () => {
  const location = useLocation();
  const [userData, setUserData] = useState({ nome: '', email: '' });
  const token = localStorage.getItem('token');

  useEffect(() => {
    async function fetchUserData() {
      try {
        const token = localStorage.getItem('token'); // Certifique-se de definir o token corretamente
        //console.log("Token:", token);
        const response = await axios.get('/api/user', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        //console.log("Resposta do servidor:", response.data); // Verifique a resposta do servidor

        // Verifique se os dados estão presentes antes de atualizar o estado
        if (response.data && response.data.nome && response.data.email) {
          const { nome, email } = response.data;
          setUserData({ nome: nome, email: email });
        } else {
          console.error("Dados do usuário não encontrados.");
        }
      } catch (error:any) {
        console.error('Error fetching user data', error);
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

  return (
    <IonMenu contentId="main" type="overlay">
      <IonContent>
        <IonList id="inbox-list">
          <IonItem button routerLink="/homepage" lines="none">
            <img src={Logo} alt="Logo" className="logo-icon" />
            <IonLabel>
              <h2><b>{userData.nome || 'Nome não disponível'}</b></h2>
              <p>{userData.email || 'email não disponível'}</p>
            </IonLabel>
          </IonItem>
          {appPages.map((appPage, index) => (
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
          ))}
        </IonList>
      </IonContent>
    </IonMenu>
  );
};

export default Menu;
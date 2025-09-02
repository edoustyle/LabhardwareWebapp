import { 
  IonButtons, IonContent, IonHeader, IonMenuButton, 
  IonTitle, IonToolbar, IonSplitPane, IonGrid,
  IonRow, IonCol, IonCard, IonCardHeader, 
  IonCardSubtitle, IonCardTitle, IonCardContent,
  IonImg, IonButton, IonIcon
} from '@ionic/react';
import { useParams } from 'react-router';
import { hardwareChipOutline, hammerOutline, flashOutline, arrowForward } from 'ionicons/icons';
import './HomePage.css';
import Menu from '../components/Menu';
import LogoutButton from '../components/LogoutButton';
import CartButton from '../components/CardButton';
import SaldoIcon from '../components/SaldoIcon';
import NotificationIcon from '../components/NotificationIcon';
import TaxaStatus from '../components/TaxaStatus';
import BlockedStatus from '../components/BlockedStatus';
import LabHome from '../images/ChatGPT Image 7_04_2025, 16_35_21.png';
import KitProto from '../images/kit-prototipagem-basico-com-protoboard-400-pontos-jumpers-41-pecas-removebg-preview.png';
import Arduino from '../images/1200px-Arduino-uno-perspective-transparent.png';
import FerroDeSolda from '../images/ferro-de-solda.png';
import Capacitor from '../images/capacitor-removebg-preview.png';

const Home: React.FC = () => {
  const { name } = useParams<{ name: string; }>();

  return (
    <IonSplitPane contentId="main">
      <Menu/>
      <IonContent className="home-page-content">
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
            <div className="buttons-scroll-container">
              <div className="horizontal-scroll">
                <IonTitle className="welcome-title">Página Principal</IonTitle>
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
        </IonHeader>

        {/* Conteúdo Principal */}
        <div className="main-content">
          {/* Banner de Boas-Vindas */}
          <IonGrid className="welcome-banner">
            <IonRow className="ion-align-items-center">
              <IonCol size="12" sizeMd="6">
                <h1>Bem-vindo ao Laboratório de Hardware</h1>
                <p className="lead">
                  Aqui você pode comprar ou emprestar ferramentas e componentes eletrônicos 
                  para seus projetos acadêmicos e pessoais.
                </p>
                <div className="cta-buttons">
                  <IonButton className='custom-button-invert' fill="solid" color="primary" routerLink="/ferramentas">
                    Ver Itens
                    <IonIcon slot="end" icon={arrowForward} />
                  </IonButton>
                  <IonButton className='custom-button-invert2' fill="outline" color="white" routerLink="/como-funciona">
                    Como Funciona
                  </IonButton>
                </div>
              </IonCol>
              <IonCol size="12" sizeMd="6" className="ion-text-center">
                <IonImg 
                  src= {LabHome}
                  alt="Laboratório de Hardware"
                  className="welcome-image"
                />
              </IonCol>
            </IonRow>
          </IonGrid>

          {/* Destaques */}
          <IonGrid className="features-section">
            <IonRow>
              <IonCol size="12">
                <h2 className="section-title">O que oferecemos</h2>
              </IonCol>
            </IonRow>
            
            <IonRow>
              <IonCol size="12" sizeMd="4">
                <IonCard className="feature-card">
                  <IonCardHeader>
                    <IonIcon icon={hardwareChipOutline} className="feature-icon" />
                    <IonCardSubtitle>Componentes</IonCardSubtitle>
                    <IonCardTitle>Variedade</IonCardTitle>
                  </IonCardHeader>
                  <IonCardContent>
                    Acesso a centenas de componentes eletrônicos e ferramentas 
                    especializadas para seus projetos.
                  </IonCardContent>
                </IonCard>
              </IonCol>
              
              <IonCol size="12" sizeMd="4">
                <IonCard className="feature-card">
                  <IonCardHeader>
                    <IonIcon icon={hammerOutline} className="feature-icon" />
                    <IonCardSubtitle>Ferramentas</IonCardSubtitle>
                    <IonCardTitle>Qualidade</IonCardTitle>
                  </IonCardHeader>
                  <IonCardContent>
                    Ferramentas de alta qualidade disponíveis para compra ou empréstimo 
                    conforme suas necessidades.
                  </IonCardContent>
                </IonCard>
              </IonCol>
              
              <IonCol size="12" sizeMd="4">
                <IonCard className="feature-card">
                  <IonCardHeader>
                    <IonIcon icon={flashOutline} className="feature-icon" />
                    <IonCardSubtitle>Suporte</IonCardSubtitle>
                    <IonCardTitle>Assistência</IonCardTitle>
                  </IonCardHeader>
                  <IonCardContent>
                    Nossa equipe está pronta para ajudar com dúvidas técnicas e 
                    orientações sobre o uso dos equipamentos.
                  </IonCardContent>
                </IonCard>
              </IonCol>
            </IonRow>
          </IonGrid>

          {/* Destaque de Ferramentas */}
          <IonGrid className="highlight-section">
            <IonRow>
              <IonCol size="12">
                <h2 className="section-title">Itens em Destaque</h2>
              </IonCol>
            </IonRow>
            <IonRow>
              <IonCol size="6" sizeMd="3">
                <IonCard className="tool-card" button routerLink="/detalhes/26">
                  <IonImg src={KitProto} />
                  <IonCardHeader>
                    <IonCardSubtitle>Kit</IonCardSubtitle>
                    <IonCardTitle>Protoboard + Jumpers</IonCardTitle>
                  </IonCardHeader>
                </IonCard>
              </IonCol>
              <IonCol size="6" sizeMd="3">
                <IonCard className="tool-card" button routerLink="/detalhes/16">
                  <IonImg src={Arduino} />
                  <IonCardHeader>
                    <IonCardSubtitle>Componente</IonCardSubtitle>
                    <IonCardTitle>Arduino Uno</IonCardTitle>
                  </IonCardHeader>
                </IonCard>
              </IonCol>
              <IonCol size="6" sizeMd="3">
                <IonCard className="tool-card" button routerLink="/detalhes/15">
                  <IonImg src={FerroDeSolda} />
                  <IonCardHeader>
                    <IonCardSubtitle>Ferramenta</IonCardSubtitle>
                    <IonCardTitle>Ferro de Solda</IonCardTitle>
                  </IonCardHeader>
                </IonCard>
              </IonCol>
              <IonCol size="6" sizeMd="3">
                <IonCard className="tool-card" button routerLink="/detalhes/25">
                  <IonImg src={Capacitor} />
                  <IonCardHeader>
                    <IonCardSubtitle>Componente</IonCardSubtitle>
                    <IonCardTitle>Capacitor 470uF 100V</IonCardTitle>
                  </IonCardHeader>
                </IonCard>
              </IonCol>
            </IonRow>
          </IonGrid>
        </div>
      </IonContent>
    </IonSplitPane>
  );
};

export default Home;
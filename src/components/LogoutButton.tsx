import { IonIcon, IonButton } from '@ionic/react';
import { logOutOutline } from 'ionicons/icons'; // Ícone de bloqueio
import { useHistory } from 'react-router';

const LogoutButton = () => {
  const history = useHistory();

  const handleLogout = () => {
    localStorage.removeItem('token');
    history.push('/login');
  };

  return (
    <div className="ion-text-end">
      <IonButton onClick={handleLogout} fill="clear">
        <IonIcon icon={logOutOutline} size="large" color="danger" />
      </IonButton>
    </div>
  );
};

export default LogoutButton;
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LoginModal from './LoginModal';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [showRegister, setShowRegister] = useState(false);

  const handleClose = () => {
    navigate('/');
  };

  const handleSwitchToRegister = () => {
    navigate('/register');
  };

  return (
    <LoginModal
      open={true}
      onClose={handleClose}
      onSwitchToRegister={handleSwitchToRegister}
    />
  );
};

export default LoginPage;

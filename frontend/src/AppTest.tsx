import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { FirebaseAuthProvider } from './context/FirebaseAuthContext';
import FirebaseLoginForm from './components/auth/FirebaseLoginForm';
import FirebaseRegisterForm from './components/auth/FirebaseRegisterForm';

const theme = createTheme({
  palette: {
    primary: {
      main: '#2E7D32',
    },
    secondary: {
      main: '#FFC107',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
        },
      },
    },
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <FirebaseAuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<FirebaseLoginForm />} />
            <Route path="/register" element={<FirebaseRegisterForm />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Router>
      </FirebaseAuthProvider>
    </ThemeProvider>
  );
}

export default App;
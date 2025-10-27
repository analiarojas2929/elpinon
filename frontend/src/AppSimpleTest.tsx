import React from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import SimpleFirebaseTest from './components/SimpleFirebaseTest';

const theme = createTheme({
  palette: {
    primary: {
      main: '#2E7D32',
    },
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SimpleFirebaseTest />
    </ThemeProvider>
  );
}

export default App;
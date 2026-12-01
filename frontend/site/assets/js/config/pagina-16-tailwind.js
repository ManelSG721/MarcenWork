/* Configuração Tailwind extraída do HTML de origem; mantém os tokens próprios da tela. */
tailwind.config = {
      theme: {
        extend: {
          colors: {
            marcen: {
              bg: '#fbf9f6',
              primary: '#8d5b4c',
              'primary-hover': '#7a4d3f',
              active: '#f3ece7',
              accent: '#b46d3b',
              border: '#e8e2dc',
              dark: '#1f1e1d',
              muted: '#716e6b'
            },
            status: {
              amber: {
                bg: '#fcf3e6',
                text: '#b26a15',
                dot: '#d97706'
              },
              green: {
                bg: '#edf7ed',
                text: '#2e7d32',
                dot: '#388e3c'
              }
            }
          },
          fontFamily: {
            sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
          }
        }
      }
    }

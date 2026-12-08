/* Configuração Tailwind extraída do HTML de origem; mantém os tokens próprios da tela. */
tailwind.config = {
      theme: {
        extend: {
          colors: {
            brand: {
              brown: '#8b5738',
              brownHover: '#74462c',
              brownDark: '#5a341e',
              warmBg: '#fbf9f6',
              sidebarActive: '#f5ece5',
              badgeBg: '#fef3e7',
              badgeText: '#b46e27',
              borderLine: '#eee8e2'
            }
          },
          fontFamily: {
            sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
          }
        }
      }
    }

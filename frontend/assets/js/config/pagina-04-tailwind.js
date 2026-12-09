/* Configuração Tailwind extraída do HTML de origem; mantém os tokens próprios da tela. */
tailwind.config = {
      theme: {
        extend: {
          colors: {
            brand: {
              brown: '#7c4e2d',
              'brown-hover': '#6a4225',
              'light-bg': '#fbf9f6',
              'active-pill': '#f4ede6',
              border: '#e8e4de',
              text: '#2e2c29',
              muted: '#7d7a75'
            }
          },
          fontFamily: {
            sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
          }
        }
      }
    }

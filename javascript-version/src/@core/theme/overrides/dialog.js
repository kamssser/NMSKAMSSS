const dialog = skin => ({
  MuiDialog: {
    styleOverrides: {
      paper: ({ theme }) => ({
        backgroundColor: 'rgba(19, 19, 23, 0.9) !important',
        backdropFilter: 'blur(30px)',
        WebkitBackdropFilter: 'blur(30px)',
        border: '1px solid rgba(59, 130, 246, 0.15)',
        backgroundImage: 'none',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8), inset 0 0 20px rgba(59, 130, 246, 0.05)',
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 16,
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '2px',
          background: 'linear-gradient(to right, transparent, rgba(59, 130, 246, 0.6), transparent)',
          animation: 'scan 4s ease-in-out infinite',
          zIndex: 10,
          pointerEvents: 'none'
        },
        [theme.breakpoints.down('sm')]: {
          '&:not(.MuiDialog-paperFullScreen)': {
            margin: theme.spacing(4)
          }
        }
      })
    }
  },
  MuiDialogTitle: {
    defaultProps: {
      variant: 'h5'
    },
    styleOverrides: {
      root: ({ theme }) => ({
        padding: theme.spacing(12, 8, 5, 8), // Increased top padding for branding
        color: theme.palette.primary.main,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        position: 'relative',
        '&::before': {
          content: '"DEX MONITORING SYSTEM • BY KAMSSSETH"',
          position: 'absolute',
          top: theme.spacing(4.5),
          left: theme.spacing(8),
          fontSize: '0.75rem',
          fontWeight: 900,
          background: 'linear-gradient(to right, #0ea5e9, #3b82f6, #22d3ee, #0ea5e9)',
          backgroundSize: '200% auto',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          animation: 'gradient-flow 3s linear infinite',
          letterSpacing: 2,
          opacity: 1,
          pointerEvents: 'none',
          [theme.breakpoints.down('sm')]: {
            fontSize: '0.65rem',
            letterSpacing: 1
          }
        },
        '& .MuiTypography-root': {
          fontWeight: 800,
          letterSpacing: -0.5,
          textShadow: '0 0 15px rgba(59, 130, 246, 0.25)',
        }
      })
    }
  },
  MuiDialogContent: {
    styleOverrides: {
      root: ({ theme }) => ({
        padding: theme.spacing(8),
        '& + .MuiDialogContent-root, & + .MuiDialogActions-root': {
          paddingTop: 0
        }
      })
    }
  },
  MuiDialogActions: {
    styleOverrides: {
      root: ({ theme }) => ({
        padding: theme.spacing(6, 8), // Reverted to standard padding
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        position: 'relative',
        backgroundColor: 'rgba(0, 0, 0, 0.1)',
        justifyContent: 'flex-end',
        '&::after': {
          display: 'none' // Remove old branding from footer
        },
        '& .MuiButtonBase-root:not(:first-of-type)': {
          marginInlineStart: theme.spacing(3)
        }
      })
    }
  }
})

export default dialog

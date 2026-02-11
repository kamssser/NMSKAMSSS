const table = {
    MuiTableCell: {
        styleOverrides: {
            root: ({ theme }) => ({
                borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
                padding: theme.spacing(4, 5),
                color: 'rgb(var(--mui-palette-text-primaryChannel) / 0.7)'
            }),
            head: ({ theme }) => ({
                backgroundColor: 'rgba(59, 130, 246, 0.03) !important',
                color: 'var(--mui-palette-primary-main)',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '1px',
                borderBottom: '1px solid rgba(59, 130, 246, 0.2)',
                fontSize: '0.75rem'
            })
        }
    },
    MuiTableRow: {
        styleOverrides: {
            root: ({ theme }) => ({
                transition: 'all 0.2s ease',
                '&:hover': {
                    backgroundColor: 'rgba(59, 130, 246, 0.04) !important',
                    '& .MuiTableCell-root': {
                        color: 'var(--mui-palette-text-primary)',
                        borderColor: 'rgba(59, 130, 246, 0.1)'
                    }
                }
            })
        }
    }
}

export default table

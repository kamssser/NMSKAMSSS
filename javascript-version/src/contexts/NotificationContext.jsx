'use client'

import React, { createContext, useContext, useState, useCallback } from 'react'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'

const NotificationContext = createContext()

export const useNotification = () => {
    const context = useContext(NotificationContext)
    if (!context) {
        throw new Error('useNotification must be used within a NotificationProvider')
    }
    return context
}

export const NotificationProvider = ({ children }) => {
    const [open, setOpen] = useState(false)
    const [message, setMessage] = useState('')
    const [type, setType] = useState('info') // 'success', 'error', 'warning', 'info'

    const notify = useCallback((msg, severity = 'info') => {
        setMessage(msg)
        setType(severity)
        setOpen(true)
    }, [])

    const handleClose = (event, reason) => {
        if (reason === 'clickaway') return
        setOpen(false)
    }

    return (
        <NotificationContext.Provider value={{ notify }}>
            {children}
            <Snackbar
                open={open}
                autoHideDuration={4000}
                onClose={handleClose}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
                sx={{
                    marginTop: '60px',
                    '& .MuiAlert-root': {
                        width: '100%',
                        minWidth: '300px',
                        borderRadius: '12px',
                        backdropFilter: 'blur(20px)',
                        backgroundColor: (theme) =>
                            theme.palette.mode === 'dark'
                                ? 'rgba(19, 19, 23, 0.9)'
                                : 'rgba(255, 255, 255, 0.9)',
                        border: '1px solid rgba(59, 130, 246, 0.2)',
                        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5)',
                        fontWeight: 600,
                        fontSize: '0.9rem',
                        '& .MuiAlert-icon': {
                            fontSize: '1.5rem'
                        }
                    }
                }}
            >
                <Alert
                    onClose={handleClose}
                    severity={type}
                    variant="filled"
                    sx={{
                        flexGrow: 1,
                        '&.MuiAlert-filledSuccess': {
                            background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.2), rgba(21, 128, 61, 0.3))',
                            borderLeft: '4px solid #22c55e',
                            color: '#4ade80'
                        },
                        '&.MuiAlert-filledError': {
                            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(185, 28, 28, 0.3))',
                            borderLeft: '4px solid #ef4444',
                            color: '#fca5a5'
                        },
                        '&.MuiAlert-filledWarning': {
                            background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.2), rgba(161, 98, 7, 0.3))',
                            borderLeft: '4px solid #eab308',
                            color: '#fde047'
                        },
                        '&.MuiAlert-filledInfo': {
                            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(29, 78, 216, 0.3))',
                            borderLeft: '4px solid #3b82f6',
                            color: '#93c5fd'
                        }
                    }}
                >
                    {message}
                </Alert>
            </Snackbar>
        </NotificationContext.Provider>
    )
}

'use client'

import { useState } from 'react'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import { useNotification } from '@/contexts/NotificationContext'
import CardContent from '@mui/material/CardContent'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'

const MikrotikPage = () => {
    const { notify } = useNotification()
    const [bridges, setBridges] = useState([])
    const [formData, setFormData] = useState({
        name: '',
        ip_address: '',
        api_port: 8728,
        username: '',
        password: ''
    })

    const handleSubmit = async (e) => {
        e.preventDefault()
        try {
            const response = await fetch('http://localhost:8000/mikrotiks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })
            if (response.ok) {
                notify('Mikrotik Added Successfully!', 'success')
                setFormData({ name: '', ip_address: '', api_port: 8728, username: '', password: '' })
            } else {
                const errorData = await response.json()
                notify(`Failed to add Mikrotik: ${errorData.detail || response.statusText}`, 'error')
            }
        } catch (error) {
            console.error('Error adding Mikrotik:', error)
            notify('Failed to connect to backend', 'error')
        }
    }

    return (
        <Grid container spacing={6}>
            <Grid item xs={12}>
                <Typography variant='h4'>Manage Mikrotik</Typography>
            </Grid>
            <Grid item xs={12} md={8}>
                <Card>
                    <CardHeader title='Add New Mikrotik' />
                    <CardContent>
                        <form onSubmit={handleSubmit}>
                            <Grid container spacing={5}>
                                <Grid item xs={12} sm={8}>
                                    <TextField
                                        fullWidth
                                        label='Mikrotik Name'
                                        placeholder='Core Router'
                                        value={formData.name}
                                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </Grid>
                                <Grid item xs={12} sm={4}>
                                    <TextField
                                        fullWidth
                                        label='API Port'
                                        type='number'
                                        placeholder='8728'
                                        value={formData.api_port}
                                        onChange={e => setFormData({ ...formData, api_port: parseInt(e.target.value) })}
                                    />
                                </Grid>
                                <Grid item xs={12}>
                                    <TextField
                                        fullWidth
                                        label='IP Address'
                                        placeholder='192.168.88.1'
                                        value={formData.ip_address}
                                        onChange={e => setFormData({ ...formData, ip_address: e.target.value })}
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        fullWidth
                                        label='Username'
                                        placeholder='admin'
                                        value={formData.username}
                                        onChange={e => setFormData({ ...formData, username: e.target.value })}
                                    />
                                </Grid>
                                <Grid item xs={12} sm={6}>
                                    <TextField
                                        fullWidth
                                        type='password'
                                        label='Password'
                                        placeholder='············'
                                        value={formData.password}
                                        onChange={e => setFormData({ ...formData, password: e.target.value })}
                                    />
                                </Grid>
                                <Grid item xs={12}>
                                    <Button type='submit' variant='contained' color='primary'>
                                        Add Mikrotik
                                    </Button>
                                </Grid>
                            </Grid>
                        </form>
                    </CardContent>
                </Card>
            </Grid>
        </Grid>
    )
}

export default MikrotikPage

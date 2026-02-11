'use client'

import { useState, useEffect } from 'react'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import { useNotification } from '@/contexts/NotificationContext'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Divider from '@mui/material/Divider'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Paper from '@mui/material/Paper'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Box from '@mui/material/Box'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import SettingProvisModal from '@/components/SettingProvisModal'

const OltPage = () => {
    const { notify } = useNotification()
    const [olts, setOlts] = useState([])
    const [openModal, setOpenModal] = useState(false)
    const [loading, setLoading] = useState(true)
    const [openSettingModal, setOpenSettingModal] = useState(false)
    const [selectedOlt, setSelectedOlt] = useState(null)
    const [editOltId, setEditOltId] = useState(null)
    const [formData, setFormData] = useState({
        name: '',
        ip_address: '',
        type: 'ZTE-C300',
        snmp_community: '',
        snmp_version: '2',
        snmp_port: 161,
        telnet_username: '',
        telnet_password: '',
        telnet_port: 23
    })

    const fetchOlts = async () => {
        try {
            const response = await fetch('http://localhost:8000/olts')
            if (response.ok) {
                const data = await response.json()
                setOlts(data)
            } else {
                notify('Failed to fetch OLTs', 'error')
            }
        } catch (error) {
            notify('Error: ' + error.message, 'error')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchOlts()
        const interval = setInterval(fetchOlts, 30000)
        return () => clearInterval(interval)
    }, [])

    const handleEdit = (olt) => {
        setFormData({
            name: olt.name,
            ip_address: olt.ip_address,
            type: olt.type,
            snmp_community: olt.snmp_community,
            snmp_version: olt.snmp_version,
            snmp_port: olt.snmp_port,
            telnet_username: olt.telnet_username,
            telnet_password: olt.telnet_password,
            telnet_port: olt.telnet_port
        })
        setEditOltId(olt.id)
        setOpenModal(true)
    }

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this OLT?')) return
        try {
            const response = await fetch(`http://localhost:8000/olts/${id}`, { method: 'DELETE' })
            if (response.ok) {
                notify('OLT deleted successfully!', 'success')
                fetchOlts()
            } else {
                const errorData = await response.json()
                notify('Failed to delete OLT: ' + errorData.message, 'error')
            }
        } catch (error) {
            notify('Failed to delete OLT: ' + error.message, 'error')
        }
    }

    const handleTestConnection = async () => {
        try {
            const response = await fetch('http://localhost:8000/olts/test-connection', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })
            const data = await response.json()
            if (data.status === 'success') {
                notify('Connection successful!', 'success')
            } else {
                notify('Connection failed: ' + data.message, 'error')
            }
        } catch (error) {
            notify('Error testing connection: ' + error.message, 'error')
        }
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        const url = editOltId ? `http://localhost:8000/olts/${editOltId}` : 'http://localhost:8000/olts'
        const method = editOltId ? 'PUT' : 'POST'

        try {
            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })
            const data = await response.json()
            console.log('Response:', data)

            if (data.status === 'success') {
                notify(editOltId ? 'OLT updated successfully!' : 'OLT added successfully!', 'success')
                setOpenModal(false)
                setEditOltId(null)
                fetchOlts()
            } else {
                notify('Failed to save OLT: ' + data.message, 'error')
            }
        } catch (error) {
            notify('Error: ' + error.message, 'error')
        }
    }

    return (
        <Grid container spacing={6}>
            <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant='h4'>OLT Management</Typography>
                <Button
                    variant='contained'
                    color='primary'
                    onClick={() => {
                        setFormData({
                            name: '',
                            ip_address: '',
                            type: 'ZTE-C300',
                            snmp_community: '',
                            snmp_version: '2',
                            snmp_port: 161,
                            telnet_username: '',
                            telnet_password: '',
                            telnet_port: 23
                        })
                        setEditOltId(null)
                        setOpenModal(true)
                    }}
                    startIcon={<i className='ri-add-line' />}
                >
                    Add New OLT
                </Button>
            </Grid>

            <Grid item xs={12}>
                <TableContainer component={Paper}>
                    <Table sx={{ minWidth: 800 }}>
                        <TableHead>
                            <TableRow>
                                <TableCell>#</TableCell>
                                <TableCell>DEVICE</TableCell>
                                <TableCell>INFORMATION</TableCell>
                                <TableCell>SYNCHRONIZATION</TableCell>
                                <TableCell>CONNECTION</TableCell>
                                <TableCell align='right'>ACTION</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {olts.map((olt, index) => (
                                <TableRow key={olt.id}>
                                    <TableCell>{index + 1}</TableCell>
                                    <TableCell>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                                            <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
                                                <i className='ri-base-station-line' style={{ fontSize: '2rem' }} />
                                            </Box>
                                            <Box>
                                                <Typography variant='body1' fontWeight='bold' color='primary'>{olt.name}</Typography>
                                                <Typography variant='body2'>{olt.ip_address}</Typography>
                                                <Typography variant='caption' display='block'>{olt.hardware_version || 'N/A'}</Typography>
                                                <Typography variant='caption' display='block'>{olt.software_version || 'N/A'}</Typography>
                                            </Box>
                                        </Box>
                                    </TableCell>
                                    <TableCell>
                                        <Grid container spacing={1}>
                                            <Grid item xs={6} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <i className='ri-temp-hot-line' style={{ color: '#ff9800' }} />
                                                <Typography variant='body2'>{olt.temperature ? `${olt.temperature}°C` : '-'}</Typography>
                                            </Grid>
                                            <Grid item xs={6} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <i className='ri-cpu-line' style={{ color: '#2196f3' }} />
                                                <Typography variant='body2'>{olt.type}</Typography>
                                            </Grid>
                                            <Grid item xs={6} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <i className='ri-broadcast-line' style={{ color: '#4caf50' }} />
                                                <Typography variant='body2'>{olt.onu_count || 0}</Typography>
                                            </Grid>
                                            <Grid item xs={12} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <i className='ri-time-line' style={{ color: '#757575' }} />
                                                <Typography variant='caption'>{olt.uptime || '-'}</Typography>
                                            </Grid>
                                        </Grid>
                                    </TableCell>
                                    <TableCell>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                            <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                                                <CircularProgress variant='determinate' value={100} size={40} color='success' />
                                                <Box sx={{ top: 0, left: 0, bottom: 0, right: 0, position: 'absolute', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <Typography variant='caption' component='div' color='text.secondary'>100%</Typography>
                                                </Box>
                                            </Box>
                                            <Box>
                                                <Typography variant='caption' display='block' color='success.main' fontWeight='bold'><i className='ri-checkbox-circle-line' /> Completed</Typography>
                                                <Typography variant='caption'>{new Date(olt.last_checked || olt.created_at).toLocaleDateString()}</Typography>
                                            </Box>
                                        </Box>
                                    </TableCell>
                                    <TableCell>
                                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                            <Chip label='Telnet Connected' color={olt.status === 'Online' ? 'success' : 'error'} size='small' variant='tonal' />
                                            <Chip label='SNMP Connected' color={olt.status === 'Online' ? 'success' : 'error'} size='small' variant='tonal' />
                                        </Box>
                                    </TableCell>
                                    <TableCell align='right'>
                                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                            <Button size='small' variant='outlined' startIcon={<i className='ri-edit-line' />} onClick={() => handleEdit(olt)}>Edit</Button>
                                            <Button size='small' variant='outlined' color='success' startIcon={<i className='ri-refresh-line' />}>Sync</Button>
                                            <Button size='small' variant='outlined' color='info' startIcon={<i className='ri-settings-line' />} onClick={() => { setSelectedOlt(olt); setOpenSettingModal(true); }}>Setting</Button>
                                            <Button size='small' variant='outlined' color='error' startIcon={<i className='ri-delete-bin-line' />} onClick={() => handleDelete(olt.id)}>Delete</Button>
                                        </Box>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Grid>

            {/* Add OLT Modal */}
            <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth='md' fullWidth>
                <DialogTitle>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <i className='ri-base-station-line' style={{ fontSize: '1.8rem', color: 'var(--primary-color)' }} />
                        <Box>
                            <Typography variant='h5'>{editOltId ? 'Edit OLT Connection' : 'Register New OLT'}</Typography>
                            <Typography variant='caption' sx={{ color: 'text.secondary', opacity: 0.8, display: 'block' }}>Network Element Provisioning</Typography>
                        </Box>
                    </Box>
                </DialogTitle>
                <DialogContent dividers>
                    <form id='olt-form' onSubmit={handleSubmit}>
                        <Grid container spacing={4}>
                            <Grid item xs={4}><Typography variant='body1' sx={{ mt: 3 }}>OLT Name</Typography></Grid>
                            <Grid item xs={8}><TextField fullWidth size='small' value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} /></Grid>
                            <Grid item xs={4}><Typography variant='body1' sx={{ mt: 3 }}>IP Address</Typography></Grid>
                            <Grid item xs={8}><TextField fullWidth size='small' value={formData.ip_address} onChange={e => setFormData({ ...formData, ip_address: e.target.value })} /></Grid>
                            <Grid item xs={4}><Typography variant='body1' sx={{ mt: 3 }}>Type</Typography></Grid>
                            <Grid item xs={8}>
                                <FormControl fullWidth size='small'>
                                    <Select value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                                        <MenuItem value='ZTE-C300'>ZTE-C300</MenuItem>
                                        <MenuItem value='ZTE-C320'>ZTE-C320</MenuItem>
                                        <MenuItem value='Huawei'>Huawei</MenuItem>
                                    </Select>
                                </FormControl>
                            </Grid>
                            <Grid item xs={12}><Divider /></Grid>
                            <Grid item xs={4}><Typography variant='h6'>SNMP</Typography></Grid>
                            <Grid item xs={8}>
                                <Grid container spacing={3}>
                                    <Grid item xs={12}><TextField fullWidth size='small' label='Community Write (RW)' value={formData.snmp_community} onChange={e => setFormData({ ...formData, snmp_community: e.target.value })} /></Grid>
                                    <Grid item xs={6}>
                                        <FormControl fullWidth size='small'>
                                            <InputLabel>Version</InputLabel>
                                            <Select label='Version' value={formData.snmp_version} onChange={e => setFormData({ ...formData, snmp_version: e.target.value })}>
                                                <MenuItem value='1'>1</MenuItem><MenuItem value='2'>2</MenuItem><MenuItem value='3'>3</MenuItem>
                                            </Select>
                                        </FormControl>
                                    </Grid>
                                    <Grid item xs={6}><TextField fullWidth size='small' label='Port' type='number' value={formData.snmp_port} onChange={e => setFormData({ ...formData, snmp_port: parseInt(e.target.value) })} /></Grid>
                                </Grid>
                            </Grid>
                            <Grid item xs={12}><Divider /></Grid>
                            <Grid item xs={4}><Typography variant='h6'>Telnet</Typography></Grid>
                            <Grid item xs={8}>
                                <Grid container spacing={3}>
                                    <Grid item xs={12}><TextField fullWidth size='small' label='Username' value={formData.telnet_username} onChange={e => setFormData({ ...formData, telnet_username: e.target.value })} /></Grid>
                                    <Grid item xs={12}><TextField fullWidth size='small' label='Password' type='password' value={formData.telnet_password} onChange={e => setFormData({ ...formData, telnet_password: e.target.value })} /></Grid>
                                    <Grid item xs={12}><TextField fullWidth size='small' label='Port' type='number' value={formData.telnet_port} onChange={e => setFormData({ ...formData, telnet_port: parseInt(e.target.value) })} /></Grid>
                                </Grid>
                            </Grid>
                        </Grid>
                    </form>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenModal(false)} color='inherit' sx={{ fontWeight: 600 }}>Close</Button>
                    <Button onClick={handleTestConnection} color='success' variant='outlined' startIcon={<i className='ri-broadcast-line' />} sx={{ fontWeight: 600 }}>Test Connection</Button>
                    <Button type='submit' form='olt-form' variant='contained' color='primary' sx={{ fontWeight: 700, px: 8 }}>Submit</Button>
                </DialogActions>
            </Dialog>

            {/* Setting Provis Modal */}
            <SettingProvisModal
                open={openSettingModal}
                onClose={() => setOpenSettingModal(false)}
                olt={selectedOlt}
                onSuccess={fetchOlts}
            />
        </Grid>
    )
}

export default OltPage

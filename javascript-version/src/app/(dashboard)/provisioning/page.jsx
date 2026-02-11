'use client'

import { useState, useEffect } from 'react'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Paper from '@mui/material/Paper'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import RegisterModal from './register-modal'
import SettingProvisModal from '@/components/SettingProvisModal'

const ProvisioningPage = () => {
    const [onus, setOnus] = useState([])
    const [loading, setLoading] = useState(false)
    const [openRegisterModal, setOpenRegisterModal] = useState(false)
    const [openSettingModal, setOpenSettingModal] = useState(false)
    const [selectedOnu, setSelectedOnu] = useState(null)
    const [selectedOlt, setSelectedOlt] = useState(null)

    const fetchUncfgOnus = async () => {
        setLoading(true)
        try {
            const response = await fetch('http://localhost:8000/provisioning/uncfg')
            if (response.ok) {
                const data = await response.json()
                setOnus(data)
            }
        } catch (error) {
            console.error('Error fetching unconfigured ONUs:', error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <Grid container spacing={6}>
            <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant='h4'>ONU Provisioning</Typography>
                <Button
                    variant='contained'
                    startIcon={loading ? <CircularProgress size={20} color='inherit' /> : <i className='ri-refresh-line' />}
                    onClick={fetchUncfgOnus}
                    disabled={loading}
                    sx={{
                        background: 'var(--tanstack-gradient)',
                        boxShadow: 'var(--tanstack-glow)',
                        '&:hover': {
                            background: 'var(--tanstack-gradient)',
                            filter: 'brightness(1.1)'
                        }
                    }}
                >
                    Scan All OLT
                </Button>
            </Grid>
            <Grid item xs={12}>
                <Card>
                    <CardHeader
                        title='Unconfigured ONU List'
                        subheader='Daftar ONU yang telah terdeteksi tapi belum dikonfigurasi pada OLT'
                        action={<Chip label={`${onus.length} Detected`} sx={{
                            background: 'var(--tanstack-gradient)',
                            color: '#fff',
                            fontWeight: 600,
                            border: 'none'
                        }} size="small" />}
                    />
                    <TableContainer component={Paper}>
                        <Table sx={{ minWidth: 650 }}>
                            <TableHead>
                                <TableRow>
                                    <TableCell>OLT Name</TableCell>
                                    <TableCell>ONU Index</TableCell>
                                    <TableCell>Serial Number</TableCell>
                                    <TableCell>State</TableCell>
                                    <TableCell align='right'>Action</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {onus.map((onu, index) => (
                                    <TableRow key={`${onu.olt_id}-${onu.onu_index}-${index}`}>
                                        <TableCell>
                                            <Typography variant='body1' fontWeight='bold'>{onu.olt_name}</Typography>
                                        </TableCell>
                                        <TableCell>{onu.onu_index}</TableCell>
                                        <TableCell>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                                <i className='ri-broadcast-line' style={{ color: '#3b82f6' }} />
                                                <Typography variant='body2' sx={{ fontFamily: 'monospace', bgcolor: 'action.hover', px: 2, borderRadius: 0.5 }}>
                                                    {onu.sn}
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={onu.state}
                                                color={onu.state === 'unknown' ? 'warning' : 'primary'}
                                                size='small'
                                                variant='tonal'
                                            />
                                        </TableCell>
                                        <TableCell align='right'>
                                            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                                                <IconButton
                                                    size='small'
                                                    color='info'
                                                    onClick={() => {
                                                        setSelectedOlt({ id: onu.olt_id, name: onu.olt_name, default_download_profile: onu.default_download_profile, default_upload_profile: onu.default_upload_profile })
                                                        setOpenSettingModal(true)
                                                    }}
                                                    title='Setting Default Provis OLT'
                                                >
                                                    <i className='ri-settings-line' />
                                                </IconButton>
                                                <Button
                                                    variant='outlined'
                                                    size='small'
                                                    color='primary'
                                                    startIcon={<i className='ri-add-line' />}
                                                    onClick={() => {
                                                        setSelectedOnu(onu)
                                                        setOpenRegisterModal(true)
                                                    }}
                                                >
                                                    Provisioning
                                                </Button>
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {onus.length === 0 && !loading && (
                                    <TableRow>
                                        <TableCell colSpan={5} align="center" sx={{ py: 10 }}>
                                            <i className='ri-search-line' style={{ fontSize: '3rem', color: '#ccc', display: 'block' }} />
                                            <Typography variant='h6' color='text.secondary'>No unconfigured ONUs found.</Typography>
                                            <Typography variant='body2' color='text.secondary'>Try clicking Scan All OLT to update the list.</Typography>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Card>
            </Grid>

            {/* Register Modal */}
            <RegisterModal
                open={openRegisterModal}
                onClose={() => setOpenRegisterModal(false)}
                selectedOnu={selectedOnu}
            />

            {/* Setting Provis Modal */}
            <SettingProvisModal
                open={openSettingModal}
                onClose={() => setOpenSettingModal(false)}
                olt={selectedOlt}
                onSuccess={fetchUncfgOnus}
            />
        </Grid>
    )
}

export default ProvisioningPage

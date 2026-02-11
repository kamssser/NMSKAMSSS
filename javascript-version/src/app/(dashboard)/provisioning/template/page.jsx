'use client'

import { useState, useEffect } from 'react'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import SettingProvisModal from '@/components/SettingProvisModal'

const TemplateProvisioningPage = () => {
    const [olts, setOlts] = useState([])
    const [selectedOlt, setSelectedOlt] = useState(null)
    const [openModal, setOpenModal] = useState(false)

    const fetchOlts = async () => {
        try {
            const response = await fetch('http://localhost:8000/olts')
            if (response.ok) {
                setOlts(await response.json())
            }
        } catch (error) {
            console.error('Error fetching OLTs:', error)
        }
    }

    useEffect(() => {
        fetchOlts()
    }, [])

    return (
        <Grid container spacing={6}>
            <Grid item xs={12}>
                <Typography variant='h4' className='tanstack-text-gradient'>Template Provisioning</Typography>
                <Typography variant='body2' color='text.secondary'>Manage default profiling and provisioning templates for each OLT access node.</Typography>
            </Grid>

            <Grid item xs={12}>
                <Card className='glass-card overflow-hidden'>
                    <TableContainer>
                        <Table sx={{ minWidth: 650 }}>
                            <TableHead sx={{ backgroundColor: 'rgba(var(--mui-mainColorChannels-dark), 0.02)' }}>
                                <TableRow>
                                    <TableCell>OLT DEVICE</TableCell>
                                    <TableCell>DEVICE TYPE</TableCell>
                                    <TableCell>DOWNLOAD TEMPLATE</TableCell>
                                    <TableCell>UPLOAD TEMPLATE</TableCell>
                                    <TableCell align='right'>CONFIGURATION</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {olts.map((olt) => (
                                    <TableRow
                                        key={olt.id}
                                        sx={{
                                            '&:last-child td, &:last-child th': { border: 0 },
                                            '&:hover': { backgroundColor: 'rgba(var(--mui-mainColorChannels-dark), 0.01)' }
                                        }}
                                    >
                                        <TableCell component="th" scope="row">
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                                                <Box
                                                    sx={{
                                                        p: 2,
                                                        bgcolor: 'rgba(244, 63, 94, 0.1)',
                                                        borderRadius: '10px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center'
                                                    }}
                                                >
                                                    <i className='ri-base-station-line' style={{ fontSize: '1.5rem', color: '#f43f5e' }} />
                                                </Box>
                                                <Box>
                                                    <Typography variant='body1' fontWeight='600'>{olt.name}</Typography>
                                                    <Typography variant='caption' color='text.secondary'>{olt.ip_address}</Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={olt.type}
                                                size='small'
                                                variant='tonal'
                                                color={olt.type.includes('ZTE') ? 'primary' : 'warning'}
                                                sx={{ fontWeight: 600 }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            {olt.default_download_profile ? (
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                                    <i className='ri-download-cloud-2-line text-primary opacity-60' />
                                                    <Typography variant='body2' fontWeight='500'>{olt.default_download_profile}</Typography>
                                                </Box>
                                            ) : (
                                                <Typography variant='caption' color='text.disabled' fontStyle='italic'>No template set</Typography>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {olt.default_upload_profile ? (
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                                    <i className='ri-upload-cloud-2-line text-info opacity-60' />
                                                    <Typography variant='body2' fontWeight='500'>{olt.default_upload_profile}</Typography>
                                                </Box>
                                            ) : (
                                                <Typography variant='caption' color='text.disabled' fontStyle='italic'>No template set</Typography>
                                            )}
                                        </TableCell>
                                        <TableCell align='right'>
                                            <Button
                                                variant='contained'
                                                size='small'
                                                startIcon={<i className='ri-settings-5-line' />}
                                                onClick={() => { setSelectedOlt(olt); setOpenModal(true); }}
                                                sx={{
                                                    borderRadius: '8px',
                                                    boxShadow: 'none',
                                                    '&:hover': { boxShadow: '0 4px 12px rgba(244, 63, 94, 0.2)' }
                                                }}
                                            >
                                                Set Template
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Card>
            </Grid>

            <SettingProvisModal
                open={openModal}
                onClose={() => setOpenModal(false)}
                olt={selectedOlt}
                onSuccess={fetchOlts}
            />
        </Grid>
    )
}

export default TemplateProvisioningPage

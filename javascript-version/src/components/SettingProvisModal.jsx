'use client'

import { useState, useEffect } from 'react'
import Grid from '@mui/material/Grid'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import FormControl from '@mui/material/FormControl'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { useNotification } from '@/contexts/NotificationContext'
import Divider from '@mui/material/Divider'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import FormControlLabel from '@mui/material/FormControlLabel'

const SettingProvisModal = ({ open, onClose, olt, onSuccess }) => {
    const [loading, setLoading] = useState(false)
    const [profiles, setProfiles] = useState({ traffic_profiles: [], tcont_profiles: [] })
    const { notify } = useNotification()
    const [fetching, setFetching] = useState(false)
    const [formData, setFormData] = useState({
        default_download_profile: '',
        default_upload_profile: '',
        vlan_mode: 'manual'
    })

    useEffect(() => {
        if (open && olt) {
            setFormData({
                default_download_profile: olt.default_download_profile || '',
                default_upload_profile: olt.default_upload_profile || '',
                vlan_mode: olt.vlan_mode || 'manual'
            })
            fetchProfiles()
        }
    }, [open, olt])

    const fetchProfiles = async () => {
        setFetching(true)
        try {
            const response = await fetch(`http://localhost:8000/provisioning/olt-profiles?olt_id=${olt.id}`)
            const data = await response.json()
            if (data.status === 'success') {
                setProfiles(data.data)
            } else {
                notify("Error fetching OLT profiles: " + data.message, 'error')
            }
        } catch (error) {
            notify("System Error fetching OLT profiles: " + error.message, 'error')
        } finally {
            setFetching(false)
        }
    }

    const handleSubmit = async () => {
        setLoading(true)
        try {
            const response = await fetch(`http://localhost:8000/olts/${olt.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })
            const result = await response.json()
            if (result.status === 'success') {
                notify('Provisioning Template saved successfully!', 'success')
                onClose()
            } else {
                notify('Failed to save template: ' + result.message, 'error')
            }
        } catch (error) {
            notify('Error saving template: ' + error.message, 'error')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth='sm'
            fullWidth
        >
            <DialogTitle>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <i className='ri-layout-grid-line' style={{ fontSize: '1.8rem', color: 'var(--primary-color)' }} />
                    <Box>
                        <Typography variant='h5'>Config Template</Typography>
                        <Typography variant='caption' sx={{ color: 'text.secondary', opacity: 0.8, display: 'block' }}>{olt?.name} @ {olt?.ip_address}</Typography>
                    </Box>
                </Box>
            </DialogTitle>
            <DialogContent>
                <Grid container spacing={5}>
                    <Grid item xs={12}>
                        <Typography variant='caption' sx={{ mb: 1.5, display: 'block', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>Default Download Profile (Traffic)</Typography>
                        <FormControl fullWidth size='small'>
                            <Select
                                value={formData.default_download_profile}
                                onChange={(e) => setFormData({ ...formData, default_download_profile: e.target.value })}
                                displayEmpty
                                disabled={fetching}
                                sx={{ borderRadius: '8px' }}
                            >
                                <MenuItem value="" disabled>{fetching ? 'Scanning traffic profiles...' : 'Pilih Traffic Profile Default'}</MenuItem>
                                {profiles.traffic_profiles.map(prof => (
                                    <MenuItem key={prof} value={prof}>{prof}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12}>
                        <Typography variant='caption' sx={{ mb: 1.5, display: 'block', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>Default Upload Profile (TCONT)</Typography>
                        <FormControl fullWidth size='small'>
                            <Select
                                value={formData.default_upload_profile}
                                onChange={(e) => setFormData({ ...formData, default_upload_profile: e.target.value })}
                                displayEmpty
                                disabled={fetching}
                                sx={{ borderRadius: '8px' }}
                            >
                                <MenuItem value="" disabled>{fetching ? 'Scanning TCONT profiles...' : 'Pilih TCONT Profile Default'}</MenuItem>
                                {profiles.tcont_profiles.map(prof => (
                                    <MenuItem key={prof} value={prof}>{prof}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>

                    <Grid item xs={12}><Divider sx={{ my: 2 }} /></Grid>

                    <Grid item xs={12}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.5 }}>
                            <i className='ri-list-settings-line' style={{ color: 'var(--primary-color)' }} />
                            <Typography variant='subtitle2' color='primary' sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>VLAN ASSIGNMENT MODE</Typography>
                        </Box>

                        <RadioGroup
                            row
                            value={formData.vlan_mode || ''}
                            onChange={(e) => setFormData({ ...formData, vlan_mode: e.target.value === '' ? null : e.target.value })}
                        >
                            <FormControlLabel
                                value='manual'
                                control={<Radio size='small' />}
                                label={<Typography variant='body2' fontWeight={500}>Manual Selection</Typography>}
                            />
                            <FormControlLabel
                                value='auto'
                                control={<Radio size='small' />}
                                label={<Typography variant='body2' fontWeight={500}>Auto Calculate (Port-based)</Typography>}
                            />
                            <FormControlLabel
                                value=''
                                control={<Radio size='small' />}
                                label={<Typography variant='body2' fontWeight={500}>Open Choice</Typography>}
                            />
                        </RadioGroup>

                        {formData.vlan_mode === 'auto' && (
                            <Box sx={{ mt: 3, p: 3, borderRadius: 1.5, bgcolor: 'rgba(59, 130, 246, 0.05)', border: '1px dashed rgba(59, 130, 246, 0.2)' }}>
                                <Typography variant='caption' color='primary' fontWeight={600} display='block' sx={{ mb: 1 }}>
                                    FORMULA OTOMATIS:
                                </Typography>
                                <Typography variant='body2' fontStyle='italic' color='text.secondary'>
                                    VLAN ID = (Card × 100) + Port
                                </Typography>
                                <Typography variant='caption' display='block' sx={{ mt: 1 }}>
                                    Contoh: Slot 1, Port 11 → VLAN 111. Sistem juga akan otomatis mencocokkan VLAN Profile yang sesuai.
                                </Typography>
                            </Box>
                        )}
                    </Grid>
                </Grid>
            </DialogContent>
            <DialogActions>
                <Box sx={{ display: 'flex', gap: 3 }}>
                    <Button onClick={onClose} color='inherit' disabled={loading} sx={{ fontWeight: 600 }}>Cancel</Button>
                    <Button
                        onClick={handleSubmit}
                        variant='contained'
                        color='primary'
                        disabled={loading || fetching}
                        startIcon={loading ? <CircularProgress size={20} color='inherit' /> : <i className='ri-save-3-line' />}
                        sx={{
                            px: 8,
                            fontWeight: 700
                        }}
                    >
                        Save Template
                    </Button>
                </Box>
            </DialogActions>
        </Dialog>
    )
}

export default SettingProvisModal

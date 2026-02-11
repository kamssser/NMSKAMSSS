'use client'

import { useState, useEffect } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import FormControl from '@mui/material/FormControl'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import Box from '@mui/material/Box'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import FormControlLabel from '@mui/material/FormControlLabel'
import Checkbox from '@mui/material/Checkbox'
import CircularProgress from '@mui/material/CircularProgress'
import Collapse from '@mui/material/Collapse'
import { useNotification } from '@/contexts/NotificationContext'
const RegisterModal = ({ open, onClose, selectedOnu }) => {
    const card = selectedOnu?.card || selectedOnu?.onu_index?.split('_')?.[1]?.split('/')?.[1] || ''
    const port = selectedOnu?.port || selectedOnu?.onu_index?.split('_')?.[1]?.split('/')?.[2]?.split(':')?.[0] || ''

    const { notify } = useNotification()
    const [loading, setLoading] = useState(false)
    const [fetchingId, setFetchingId] = useState(false)
    const [fetchingProfiles, setFetchingProfiles] = useState(false)
    const [showResult, setShowResult] = useState(false)
    const [showSuccess, setShowSuccess] = useState(false)
    const [checkingIp, setCheckingIp] = useState(false)
    const [onuIp, setOnuIp] = useState(null)
    const [onuStatus, setOnuStatus] = useState(null)
    const [opticalPower, setOpticalPower] = useState(null)
    const [showAdvanced, setShowAdvanced] = useState(false)
    const [executionLog, setExecutionLog] = useState('')
    const [oltProfiles, setOltProfiles] = useState({
        vlan_ids: [],
        vlan_profiles: [],
        tcont_profiles: [],
        traffic_profiles: []
    })

    const [formData, setFormData] = useState({
        olt_id: selectedOnu?.olt_id || '',
        olt_name: selectedOnu?.olt_name || '',
        card: card,
        port: port,
        onu_id_type: 'Automatic',
        onu_id: '',
        sn: selectedOnu?.sn || '',
        onu_type: 'ALL',
        name: '',
        description: '',
        use_name: true,
        use_description: false,
        vlan_id: '',
        vlan: '',
        vlan_mode: selectedOnu?.vlan_mode || 'manual',
        download_profile: '',
        upload_profile: '',
        ppp_username: '',
        ppp_password: ''
    })

    useEffect(() => {
        if (open && selectedOnu) {
            const parsedCard = selectedOnu.card || selectedOnu.onu_index?.split('_')?.[1]?.split('/')?.[1] || ''
            const parsedPort = selectedOnu.port || selectedOnu.onu_index?.split('_')?.[1]?.split('/')?.[2]?.split(':')?.[0] || ''

            setFormData({
                olt_id: selectedOnu.olt_id || '',
                olt_name: selectedOnu.olt_name || '',
                card: parsedCard,
                port: parsedPort,
                onu_id_type: 'Automatic',
                onu_id: '',
                sn: selectedOnu.sn || '',
                onu_type: 'ALL',
                name: '',
                description: '',
                use_name: true,
                use_description: false,
                vlan_id: '',
                vlan: '',
                vlan_mode: selectedOnu.vlan_mode || 'manual',
                download_profile: '',
                upload_profile: '',
                ppp_username: '',
                ppp_password: ''
            })
        }
    }, [open, selectedOnu])

    useEffect(() => {
        if (open && formData.olt_id) {
            const fetchData = async () => {
                setFetchingProfiles(true)
                try {
                    const resp = await fetch(`http://localhost:8000/provisioning/olt-profiles?olt_id=${formData.olt_id}`)
                    const data = await resp.json()
                    if (data.status === 'success') {
                        setOltProfiles(data.data)

                        setFormData(prev => {
                            let currentVlanMode = prev.vlan_mode
                            if (selectedOnu?.vlan_mode) {
                                currentVlanMode = selectedOnu.vlan_mode
                            }

                            let updatedVlanId = prev.vlan_id
                            let updatedVlanProfile = prev.vlan

                            // Auto VLAN Logic
                            if (currentVlanMode === 'auto') {
                                const c = parseInt(prev.card)
                                const p = parseInt(prev.port)
                                if (!isNaN(c) && !isNaN(p)) {
                                    updatedVlanId = (c * 100) + p
                                    const match = data.data.vlan_profiles.find(prof =>
                                        prof.toString() === updatedVlanId.toString() ||
                                        prof.toString().includes(`VLAN${updatedVlanId}`) ||
                                        prof.toString().includes(`VLAN_${updatedVlanId}`)
                                    )
                                    if (match) updatedVlanProfile = match
                                }
                            }
                            // Static VLAN Logic
                            else if (currentVlanMode === 'static') {
                                updatedVlanId = selectedOnu?.default_vlan_id || prev.vlan_id
                                updatedVlanProfile = selectedOnu?.default_vlan || prev.vlan
                            }

                            return {
                                ...prev,
                                vlan_mode: currentVlanMode,
                                download_profile: selectedOnu?.default_download_profile || prev.download_profile,
                                upload_profile: selectedOnu?.default_upload_profile || prev.upload_profile,
                                vlan_id: updatedVlanId,
                                vlan: updatedVlanProfile
                            }
                        })
                    } else {
                        notify("Error fetching OLT profiles: " + data.message, 'error')
                    }
                } catch (e) {
                    notify("System Error fetching OLT profiles: " + e.message, 'error')
                } finally {
                    setFetchingProfiles(false)
                }

                if (formData.olt_id && formData.card && formData.port && formData.onu_id_type === 'Automatic') {
                    setFetchingId(true)
                    try {
                        const resp = await fetch(`http://localhost:8000/provisioning/next-onu-id?olt_id=${formData.olt_id}&card=${formData.card}&port=${formData.port}`)
                        const data = await resp.json()
                        if (data.status === 'success') {
                            setFormData(prev => ({ ...prev, onu_id: data.next_id }))
                        } else if (data.status === 'full') {
                            setFormData(prev => ({ ...prev, onu_id: 'FULL' }))
                        } else {
                            setFormData(prev => ({ ...prev, onu_id: 'ERR' }))
                            notify("Error fetching Next ONU ID: " + (data.message || 'Unknown Error'), 'error')
                        }
                    } catch (e) {
                        setFormData(prev => ({ ...prev, onu_id: 'ERR' }))
                        notify("System Error fetching ONU ID: " + e.message, 'error')
                    } finally {
                        setFetchingId(false)
                    }
                }
            }
            fetchData()
        }
    }, [open, formData.olt_id, formData.card, formData.port])

    const handleSubmit = async () => {
        setLoading(true)
        try {
            const response = await fetch('http://localhost:8000/provisioning/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })
            const result = await response.json()
            if (result.status === 'success') {
                notify('ONU Registered Successfully', 'success')
                setExecutionLog(result.log || '')
                setShowSuccess(true)
            } else {
                notify('Registration Failed: ' + result.message, 'error')
                if (result.log) {
                    setExecutionLog(result.log)
                    setShowResult(true)
                }
            }
        } catch (error) {
            notify('Failed to connect to backend: ' + error.message, 'error')
        } finally {
            setLoading(false)
        }
    }

    const handleCheckIp = async () => {
        setCheckingIp(true)
        setOnuIp(null)
        setOpticalPower(null)
        try {
            // onu_index format: 1/card/port:id
            const onuIndex = `1/${formData.card}/${formData.port}:${formData.onu_id}`
            const response = await fetch(`http://localhost:8000/monitoring/onu-details?olt_id=${formData.olt_id}&onu_index=${onuIndex}`)
            const data = await response.json()

            // Always set optical power if available, regardless of IP status
            if (data.optical_power) {
                setOpticalPower(data.optical_power)
            }

            if (data.current_ip) {
                setOnuIp(data.current_ip)
                setOnuStatus(data.wan_status || 'Connected')
                notify('IP Address Found: ' + data.current_ip, 'success')
            } else {
                // If IP not found but we have power, show that at least
                if (data.optical_power) {
                    notify('Signal Detected (' + data.optical_power + '), but IP not assigned yet.', 'warning')
                } else {
                    notify('IP Address not found yet. Please wait a moment.', 'info')
                }
            }
        } catch (error) {
            notify('Error checking IP: ' + error.message, 'error')
        } finally {
            setCheckingIp(false)
        }
    }

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth='md'
            fullWidth
        >
            <DialogTitle>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <i className='ri-rocket-2-line' style={{ fontSize: '1.8rem', color: 'var(--primary-color)' }} />
                    <Box>
                        <Typography variant='h5'>Onboarding ONU</Typography>
                        <Typography variant='caption' sx={{ color: 'text.secondary', opacity: 0.8, display: 'block' }}>System Provisioning Protocol Initialized</Typography>
                    </Box>
                </Box>
            </DialogTitle>
            <DialogContent>
                <Grid container spacing={5}>
                    <Grid item xs={3}>
                        <Typography variant='subtitle2' color='primary' sx={{ mt: 1, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>Data OLT</Typography>
                    </Grid>
                    <Grid item xs={9}>
                        <TextField
                            fullWidth
                            size='small'
                            disabled
                            variant='filled'
                            value={`${formData.olt_name} - IP: ${selectedOnu?.olt_ip || ''}`}
                            sx={{ '& .MuiFilledInput-root': { borderRadius: 1 }, mb: 1 }}
                        />
                    </Grid>

                    <Grid item xs={3}>
                        <Typography variant='subtitle2' color='primary' sx={{ mt: 1, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>Lokasi Port</Typography>
                    </Grid>
                    <Grid item xs={9}>
                        <Box sx={{ display: 'flex', gap: 4 }}>
                            <Box sx={{ flex: 1 }}>
                                <Typography variant='caption' sx={{ mb: 1, display: 'block', fontWeight: 600 }}>Card</Typography>
                                <TextField fullWidth size='small' value={formData.card} disabled variant='filled' />
                            </Box>
                            <Box sx={{ flex: 1 }}>
                                <Typography variant='caption' sx={{ mb: 1, display: 'block', fontWeight: 600 }}>Port</Typography>
                                <TextField fullWidth size='small' value={formData.port} disabled variant='filled' />
                            </Box>
                            <Box sx={{ flex: 1.5 }}>
                                <Typography variant='caption' sx={{ mb: 1, display: 'block', fontWeight: 600 }}>ONU ID</Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                    <TextField
                                        size='small'
                                        sx={{ width: 80 }}
                                        value={formData.onu_id}
                                        disabled={formData.onu_id_type === 'Automatic'}
                                        error={formData.onu_id === 'FULL'}
                                        onChange={(e) => setFormData({ ...formData, onu_id: e.target.value })}
                                    />
                                    <RadioGroup
                                        row
                                        value={formData.onu_id_type}
                                        onChange={(e) => setFormData({ ...formData, onu_id_type: e.target.value })}
                                    >
                                        <FormControlLabel value='Automatic' control={<Radio size='small' />} label={<Typography variant='body2'>Auto</Typography>} />
                                        <FormControlLabel value='Manually' control={<Radio size='small' />} label={<Typography variant='body2'>Manual</Typography>} />
                                    </RadioGroup>
                                </Box>
                            </Box>
                        </Box>
                    </Grid>

                    <Grid item xs={3}>
                        <Typography variant='subtitle2' color='primary' sx={{ mt: 1, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>Identitas</Typography>
                    </Grid>
                    <Grid item xs={9}>
                        <Box sx={{ mb: 4 }}>
                            <Typography variant='caption' sx={{ mb: 1, display: 'block', fontWeight: 600 }}>Serial Number</Typography>
                            <TextField fullWidth size='small' value={formData.sn} disabled variant='outlined' sx={{ bgcolor: 'rgba(var(--mui-mainColorChannels-dark), 0.02)', mb: 1 }} />
                        </Box>

                        <Typography variant='caption' sx={{ mb: 1, display: 'block', fontWeight: 600 }}>Type / Model</Typography>
                        <FormControl fullWidth size='small'>
                            <Select
                                value={formData.onu_type}
                                onChange={(e) => setFormData({ ...formData, onu_type: e.target.value })}
                                disabled
                            >
                                <MenuItem value="ALL">Generic ALL</MenuItem>
                                <MenuItem value="F609">ZTE F609</MenuItem>
                                <MenuItem value="F660">ZTE F660</MenuItem>
                                <MenuItem value="HG8245">Huawei HG8245</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>

                    <Grid item xs={3}>
                        <Typography variant='subtitle2' color='primary' sx={{ mt: 1, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>Options</Typography>
                    </Grid>
                    <Grid item xs={9}>
                        <Box sx={{ display: 'flex', gap: 6, mb: 4 }}>
                            <FormControlLabel control={<Checkbox size='small' checked={formData.use_name} onChange={(e) => setFormData({ ...formData, use_name: e.target.checked })} />} label={<Typography variant='body2'>Name</Typography>} />
                            <FormControlLabel control={<Checkbox size='small' checked={formData.use_description} onChange={(e) => setFormData({ ...formData, use_description: e.target.checked })} />} label={<Typography variant='body2'>Desc</Typography>} />
                        </Box>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            {formData.use_name && <TextField fullWidth size='small' label='Name' value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />}
                            {formData.use_description && <TextField fullWidth size='small' label='Description' value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />}
                        </Box>
                    </Grid>

                    <Grid item xs={12}><Divider sx={{ my: 4 }} /></Grid>

                    <Grid item xs={3}>
                        <Typography variant='subtitle2' color='primary' sx={{ mt: 1, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>Service</Typography>
                    </Grid>
                    <Grid item xs={9}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4, mb: 4 }}>
                            <TextField fullWidth size='small' label='PPPoE User' value={formData.ppp_username} onChange={(e) => setFormData({ ...formData, ppp_username: e.target.value })} />
                            <TextField fullWidth size='small' label='PPPoE Pass' type='password' value={formData.ppp_password} onChange={(e) => setFormData({ ...formData, ppp_password: e.target.value })} />
                        </Box>

                        <Box sx={{ mb: 4 }}>
                            <Button
                                fullWidth
                                variant='outlined'
                                size='small'
                                onClick={() => setShowAdvanced(!showAdvanced)}
                                startIcon={<i className={showAdvanced ? 'ri-arrow-up-s-line' : 'ri-settings-4-line'} />}
                                sx={{
                                    justifyContent: 'flex-start',
                                    textTransform: 'none',
                                    border: '1px solid rgba(59, 130, 246, 0.2)',
                                    bgcolor: showAdvanced ? 'rgba(59, 130, 246, 0.05)' : 'transparent',
                                    fontWeight: 700,
                                    letterSpacing: 0.5,
                                    py: 2,
                                    '&:hover': {
                                        bgcolor: 'rgba(59, 130, 246, 0.1)',
                                        border: '1px solid rgba(59, 130, 246, 0.4)'
                                    }
                                }}
                            >
                                {showAdvanced ? 'Hide Advanced Provisioning' : 'Show Advanced Provisioning (VLAN & Profiles)'}
                            </Button>
                        </Box>

                        <Collapse in={showAdvanced}>
                            <Box sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <Box>
                                    <Typography variant='caption' sx={{ mb: 1, display: 'block', fontWeight: 600 }}>VLAN Mode</Typography>
                                    <RadioGroup
                                        row
                                        value={formData.vlan_mode || 'manual'}
                                        onChange={(e) => {
                                            const newMode = e.target.value
                                            setFormData(prev => {
                                                let updatedVlanId = prev.vlan_id
                                                let updatedVlanProfile = prev.vlan

                                                if (newMode === 'auto') {
                                                    const c = parseInt(prev.card)
                                                    const p = parseInt(prev.port)
                                                    if (!isNaN(c) && !isNaN(p)) {
                                                        updatedVlanId = (c * 100) + p
                                                        const match = oltProfiles.vlan_profiles.find(prof =>
                                                            prof.toString() === updatedVlanId.toString() ||
                                                            prof.toString().includes(`VLAN${updatedVlanId}`) ||
                                                            prof.toString().includes(`VLAN_${updatedVlanId}`)
                                                        )
                                                        if (match) updatedVlanProfile = match
                                                    }
                                                }

                                                return {
                                                    ...prev,
                                                    vlan_mode: newMode,
                                                    vlan_id: updatedVlanId,
                                                    vlan: updatedVlanProfile
                                                }
                                            })
                                        }}
                                        sx={{ mb: 2 }}
                                    >
                                        <FormControlLabel
                                            value='manual'
                                            disabled={!!selectedOnu?.vlan_mode}
                                            control={<Radio size='small' />}
                                            label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Typography variant='body2'>Manual</Typography> {!!selectedOnu?.vlan_mode && <i className='ri-lock-line' style={{ fontSize: '0.8rem', opacity: 0.5 }} />}</Box>}
                                        />
                                        <FormControlLabel
                                            value='auto'
                                            disabled={!!selectedOnu?.vlan_mode}
                                            control={<Radio size='small' />}
                                            label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Typography variant='body2'>Auto</Typography> {!!selectedOnu?.vlan_mode && <i className='ri-lock-line' style={{ fontSize: '0.8rem', opacity: 0.5 }} />}</Box>}
                                        />
                                        <FormControlLabel
                                            value='static'
                                            disabled={!!selectedOnu?.vlan_mode}
                                            control={<Radio size='small' />}
                                            label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Typography variant='body2'>Static</Typography> {!!selectedOnu?.vlan_mode && <i className='ri-lock-line' style={{ fontSize: '0.8rem', opacity: 0.5 }} />}</Box>}
                                        />
                                    </RadioGroup>
                                </Box>

                                <Box>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                                        <Typography variant='caption' sx={{ fontWeight: 600 }}>VLAN ID</Typography>
                                        {formData.vlan_mode === 'static' && <i className='ri-lock-line' style={{ fontSize: '0.8rem', color: 'var(--primary-color)', opacity: 0.7 }} />}
                                    </Box>
                                    <FormControl fullWidth size='small'>
                                        <Select
                                            value={formData.vlan_id}
                                            onChange={(e) => setFormData({ ...formData, vlan_id: e.target.value })}
                                            displayEmpty
                                            disabled={fetchingProfiles || formData.vlan_mode === 'auto' || formData.vlan_mode === 'static'}
                                        >
                                            <MenuItem value="" disabled>{fetchingProfiles ? 'Scanning...' : 'Select VLAN ID'}</MenuItem>
                                            {oltProfiles.vlan_ids.map(vid => <MenuItem key={vid} value={vid}>VLAN {vid}</MenuItem>)}
                                        </Select>
                                    </FormControl>
                                </Box>

                                <Box>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                                        <Typography variant='caption' sx={{ fontWeight: 600 }}>VLAN Profile</Typography>
                                        {formData.vlan_mode === 'static' && <i className='ri-lock-line' style={{ fontSize: '0.8rem', color: 'var(--primary-color)', opacity: 0.7 }} />}
                                    </Box>
                                    <FormControl fullWidth size='small'>
                                        <Select
                                            value={formData.vlan}
                                            onChange={(e) => setFormData({ ...formData, vlan: e.target.value })}
                                            displayEmpty
                                            disabled={fetchingProfiles || formData.vlan_mode === 'auto' || formData.vlan_mode === 'static'}
                                        >
                                            <MenuItem value="" disabled>{fetchingProfiles ? 'Scanning...' : 'Select VLAN Profile'}</MenuItem>
                                            {oltProfiles.vlan_profiles.map(prof => <MenuItem key={prof} value={prof}>{prof}</MenuItem>)}
                                        </Select>
                                    </FormControl>
                                </Box>

                                <Grid container spacing={4}>
                                    <Grid item xs={6}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                                            <Typography variant='caption' sx={{ fontWeight: 600 }}>Download Profile</Typography>
                                            {!!selectedOnu?.default_download_profile && <i className='ri-lock-line' style={{ fontSize: '0.8rem', color: 'var(--primary-color)', opacity: 0.7 }} />}
                                        </Box>
                                        <FormControl fullWidth size='small'>
                                            <Select
                                                value={formData.download_profile}
                                                onChange={(e) => setFormData({ ...formData, download_profile: e.target.value })}
                                                displayEmpty
                                                disabled={fetchingProfiles || !!selectedOnu?.default_download_profile}
                                            >
                                                <MenuItem value="" disabled>{fetchingProfiles ? 'Scanning...' : 'Select Profile'}</MenuItem>
                                                {oltProfiles.traffic_profiles.map(prof => <MenuItem key={prof} value={prof}>{prof}</MenuItem>)}
                                            </Select>
                                        </FormControl>
                                    </Grid>
                                    <Grid item xs={6}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                                            <Typography variant='caption' sx={{ fontWeight: 600 }}>Upload Profile</Typography>
                                            {!!selectedOnu?.default_upload_profile && <i className='ri-lock-line' style={{ fontSize: '0.8rem', color: 'var(--primary-color)', opacity: 0.7 }} />}
                                        </Box>
                                        <FormControl fullWidth size='small'>
                                            <Select
                                                value={formData.upload_profile}
                                                onChange={(e) => setFormData({ ...formData, upload_profile: e.target.value })}
                                                displayEmpty
                                                disabled={fetchingProfiles || !!selectedOnu?.default_upload_profile}
                                            >
                                                <MenuItem value="" disabled>{fetchingProfiles ? 'Scanning...' : 'Select Profile'}</MenuItem>
                                                {oltProfiles.tcont_profiles.map(prof => <MenuItem key={prof} value={prof}>{prof}</MenuItem>)}
                                            </Select>
                                        </FormControl>
                                    </Grid>
                                </Grid>
                            </Box>
                        </Collapse>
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
                        disabled={loading || formData.onu_id === 'FULL' || formData.onu_id === 'ERR'}
                        startIcon={loading ? <CircularProgress size={20} color='inherit' /> : (formData.onu_id === 'FULL' ? <i className='ri-error-warning-line' /> : <i className='ri-rocket-2-line' />)}
                        sx={{
                            px: 8,
                            fontWeight: 700
                        }}
                    >
                        {loading ? 'Processing...' : (formData.onu_id === 'FULL' ? 'PORT FULL' : (formData.onu_id === 'ERR' ? 'ID ERROR' : 'Register ONU'))}
                    </Button>
                </Box>
            </DialogActions>

            {/* New Success Result Dialog */}
            <Dialog
                open={showSuccess}
                onClose={() => { setShowSuccess(false); onClose() }}
                maxWidth='xs'
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 4,
                        background: 'rgba(15, 23, 42, 0.95)',
                        backdropFilter: 'blur(30px)',
                        border: '1px solid rgba(34, 197, 94, 0.3)',
                        boxShadow: '0 0 50px rgba(34, 197, 94, 0.2)'
                    }
                }}
            >
                <DialogContent sx={{ textAlign: 'center', py: 12 }}>
                    <Box sx={{ mb: 6, position: 'relative', display: 'inline-flex' }}>
                        <Box sx={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            width: 100,
                            height: 100,
                            bgcolor: 'rgba(34, 197, 94, 0.2)',
                            borderRadius: '50%',
                            filter: 'blur(20px)',
                            animation: 'pulse 2s infinite'
                        }} />
                        <i className='ri-checkbox-circle-fill' style={{ fontSize: '5rem', color: '#22c55e', position: 'relative' }} />
                    </Box>
                    <Typography variant='h4' sx={{ color: '#fff', fontWeight: 900, mb: 2, letterSpacing: -1 }}>
                        PROVISIONING SUCCESS
                    </Typography>
                    <Typography sx={{ color: 'rgba(255, 255, 255, 0.7)', mb: 8, fontSize: '1.1rem' }}>
                        ONU has been successfully registered.<br />
                        <strong>Silahkan cek internet pelanggan.</strong>
                    </Typography>

                    <Box sx={{
                        bgcolor: 'rgba(255, 255, 255, 0.05)',
                        p: 5,
                        borderRadius: 3,
                        mb: 8,
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        minHeight: 100,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'center'
                    }}>
                        {checkingIp ? (
                            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                                <CircularProgress size={24} sx={{ color: '#3b82f6' }} />
                                <Typography variant='caption' sx={{ color: '#3b82f6', fontWeight: 700 }}>VERIFYING NETWORK IP...</Typography>
                            </Box>
                        ) : (onuIp || opticalPower) ? (
                            <Box>
                                <Typography variant='caption' sx={{ color: 'rgba(255, 255, 255, 0.5)', display: 'block', mb: 1 }}>CURRENT WAN IP</Typography>
                                <Typography variant='h5' sx={{ color: onuIp ? '#3b82f6' : 'rgba(255, 255, 255, 0.3)', fontWeight: 800, fontFamily: '"Fira Code", monospace', mb: 3 }}>
                                    {onuIp || 'WAITING FOR IP...'}
                                </Typography>

                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                                    <Box sx={{ textAlign: 'center' }}>
                                        <Typography variant='caption' sx={{ color: 'rgba(255, 255, 255, 0.5)', display: 'block', textTransform: 'uppercase', fontSize: '0.65rem' }}>Status</Typography>
                                        <Typography variant='body2' sx={{ color: onuIp ? '#22c55e' : '#eab308', fontWeight: 700 }}>
                                            {onuStatus || 'Provisioned'}
                                        </Typography>
                                    </Box>

                                    {opticalPower && (
                                        <>
                                            <Divider orientation="vertical" flexItem sx={{ borderRightColor: 'rgba(255, 255, 255, 0.1)' }} />
                                            <Box sx={{ textAlign: 'center' }}>
                                                <Typography variant='caption' sx={{ color: 'rgba(255, 255, 255, 0.5)', display: 'block', textTransform: 'uppercase', fontSize: '0.65rem' }}>Power (Rx)</Typography>
                                                <Typography variant='body2' sx={{ color: (opticalPower === 'N/A' || parseFloat(opticalPower) < -27) ? '#ef4444' : '#eab308', fontWeight: 700 }}>
                                                    {opticalPower}
                                                </Typography>
                                            </Box>
                                        </>
                                    )}
                                </Box>
                            </Box>
                        ) : (
                            <Typography variant='body2' sx={{ color: 'rgba(255, 255, 255, 0.4)' }}>
                                Click the button below to verify if the device has received an IP address.
                            </Typography>
                        )}
                    </Box>

                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                        <Button
                            fullWidth
                            variant='contained'
                            size='large'
                            onClick={handleCheckIp}
                            disabled={checkingIp}
                            startIcon={checkingIp ? null : <i className='ri-global-line' />}
                            sx={{
                                background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                                py: 3,
                                fontSize: '1rem',
                                fontWeight: 800,
                                boxShadow: '0 4px 15px rgba(37, 99, 235, 0.4)',
                                '&:hover': { background: '#2563eb' }
                            }}
                        >
                            {checkingIp ? 'CHECKING...' : 'CHECK IP STATUS'}
                        </Button>
                        <Button
                            fullWidth
                            variant='outlined'
                            size='large'
                            onClick={() => { setShowSuccess(false); onClose() }}
                            sx={{
                                color: 'rgba(255, 255, 255, 0.7)',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                py: 3,
                                fontWeight: 700
                            }}
                        >
                            CLOSE WINDOW
                        </Button>
                    </Box>
                </DialogContent>
            </Dialog>

            {/* Original Terminal Log Dialog (Still available if needed for failures) */}
            <Dialog
                open={showResult}
                onClose={() => { setShowResult(false); onClose() }}
                maxWidth='md'
                fullWidth
            >
                <DialogTitle>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <i className='ri-terminal-box-line' />
                        PROVISIONING LOG TERMINAL
                    </Box>
                </DialogTitle>
                <DialogContent>
                    <Box sx={{
                        bgcolor: '#050505',
                        color: '#3b82f6',
                        p: 6,
                        borderRadius: 2,
                        fontFamily: '"Fira Code", monospace',
                        fontSize: '0.85rem',
                        maxHeight: '60vh',
                        overflow: 'auto',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        boxShadow: 'inset 0 0 20px rgba(0,0,0,1)'
                    }}>
                        <pre style={{ margin: 0, whiteSpace: 'pre-wrap', textShadow: '0 0 5px rgba(59, 130, 246, 0.5)' }}>{executionLog}</pre>
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => { setShowResult(false); onClose() }}
                        variant='contained'
                        sx={{
                            background: 'var(--tanstack-gradient)',
                            boxShadow: 'var(--tanstack-glow)',
                            px: 10
                        }}
                    >
                        DISCONNECT SESSION
                    </Button>
                </DialogActions>
            </Dialog>
        </Dialog>
    )
}

export default RegisterModal

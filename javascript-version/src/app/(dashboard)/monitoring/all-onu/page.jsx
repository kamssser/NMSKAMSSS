'use client'

import { useState, useEffect } from 'react'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Tooltip from '@mui/material/Tooltip'
import { useNotification } from '@/contexts/NotificationContext'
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
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import TablePagination from '@mui/material/TablePagination'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Divider from '@mui/material/Divider'

const AllONUPage = () => {
    const { notify } = useNotification()
    const [onus, setOnus] = useState([])
    const [olts, setOlts] = useState([])
    const [selectedOltId, setSelectedOltId] = useState('all')
    const [selectedCard, setSelectedCard] = useState('')
    const [selectedPort, setSelectedPort] = useState('')
    const [loading, setLoading] = useState(false)
    const [searchTerm, setSearchTerm] = useState('')
    const [page, setPage] = useState(0)
    const [rowsPerPage, setRowsPerPage] = useState(10)

    // Hardware Info State
    const [availableCards, setAvailableCards] = useState([])
    const [hwLoading, setHwLoading] = useState(false)

    // Details Modal State
    const [detailsModalOpen, setDetailsModalOpen] = useState(false)
    const [selectedOnu, setSelectedOnu] = useState(null)
    const [onuDetails, setOnuDetails] = useState(null)
    const [detailsLoading, setDetailsLoading] = useState(false)

    const fetchOlts = async () => {
        try {
            const response = await fetch('http://localhost:8000/olts')
            const result = await response.json() // Assuming the response is always JSON
            if (result.status === 'success') {
                // The instruction provided a different context for this success message.
                // Reverting to original behavior for fetchOlts, but using notify for errors.
                setOlts(result.data) // Assuming result.data contains the OLTs
            } else if (response.ok) {
                // Fallback for original behavior if result.status is not present but response is ok
                setOlts(result)
            } else {
                notify('Gagal mengambil data OLT: ' + (result.message || response.statusText), 'error')
            }
        } catch (error) {
            notify('Error fetching OLTs: ' + error.message, 'error')
        }
    }

    const fetchHardwareInfo = async (oltId) => {
        if (oltId === 'all') {
            setAvailableCards([])
            return
        }
        setHwLoading(true)
        try {
            const response = await fetch(`http://localhost:8000/olts/${oltId}/hardware-info`)
            const result = await response.json() // Assuming the response is always JSON
            if (response.ok) {
                setAvailableCards(result.cards || [])
            } else {
                notify('Gagal mengambil info hardware: ' + (result.message || response.statusText), 'error')
            }
        } catch (error) {
            notify('Error fetching hardware info: ' + error.message, 'error')
        } finally {
            setHwLoading(false)
        }
    }

    const fetchAllOnus = async (oltId = selectedOltId, card = selectedCard, port = selectedPort) => {
        setLoading(true)
        try {
            let url = 'http://localhost:8000/monitoring/all-onus?'
            const params = []
            if (oltId !== 'all') params.push(`olt_id=${oltId}`)
            if (card) params.push(`card=${card}`)
            if (port) params.push(`port=${port}`)
            url += params.join('&')

            const response = await fetch(url)
            const result = await response.json() // Assuming the response is always JSON
            if (result.status === 'success') {
                setOnus(result.data) // Assuming result.data contains the ONUs
            } else if (response.ok) {
                // Fallback for original behavior if result.status is not present but response is ok
                setOnus(result)
            } else {
                notify('Gagal mengambil data ONU: ' + (result.message || response.statusText), 'error')
            }
        } catch (error) {
            notify('Error fetching ONUs: ' + error.message, 'error')
        } finally {
            setLoading(false)
        }
    }

    const fetchOnuDetails = async (onu) => {
        setSelectedOnu(onu)
        setDetailsModalOpen(true)
        setDetailsLoading(true)
        setOnuDetails(null)
        try {
            const response = await fetch(`http://localhost:8000/monitoring/onu-details?olt_id=${onu.olt_id}&onu_index=${onu.onu_index}`)
            if (response.ok) {
                const data = await response.json()
                setOnuDetails(data)
            }
        } catch (error) {
            console.error('Error fetching ONU details:', error)
        } finally {
            setDetailsLoading(false)
        }
    }

    useEffect(() => {
        fetchOlts()
    }, [])

    const filteredOnus = onus.filter(onu =>
        onu.sn?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        onu.olt_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        onu.gpon_onu?.includes(searchTerm)
    )

    const paginatedOnus = filteredOnus.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)

    const handleChangePage = (event, newPage) => {
        setPage(newPage)
    }

    const handleChangeRowsPerPage = (event) => {
        setRowsPerPage(parseInt(event.target.value, 10))
        setPage(0)
    }

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'working':
            case 'online': return 'success'
            case 'los':
            case 'dyinggasp':
            case 'offline': return 'error'
            case 'logging-in': return 'info'
            default: return 'warning'
        }
    }

    return (
        <Grid container spacing={6}>
            <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                    <Typography variant='h4'>ONU Monitoring</Typography>
                    <Typography variant='body2' color='text.secondary'>Monitor status dan sinyal ONU per OLT atau seluruh jaringan</Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 3 }}>
                    <TextField
                        select
                        size='small'
                        value={selectedOltId}
                        onChange={(e) => {
                            const val = e.target.value
                            setSelectedOltId(val)
                            // Reset card/port if switching OLT
                            setSelectedCard('')
                            setSelectedPort('')
                            if (val !== 'all') fetchHardwareInfo(val)
                        }}
                        SelectProps={{ native: true }}
                        sx={{ minWidth: 150 }}
                    >
                        <option value="all">Global (All OLT)</option>
                        {olts.map(olt => (
                            <option key={olt.id} value={olt.id}>{olt.name}</option>
                        ))}
                    </TextField>

                    <TextField
                        select
                        size='small'
                        disabled={selectedOltId === 'all' || hwLoading}
                        value={selectedCard}
                        onChange={(e) => {
                            setSelectedCard(e.target.value)
                            setSelectedPort('') // Reset port when card changes
                        }}
                        SelectProps={{ native: true }}
                        sx={{ minWidth: 100 }}
                        InputProps={{
                            startAdornment: hwLoading ? <CircularProgress size={16} sx={{ mr: 2 }} /> : null
                        }}
                    >
                        <option value="">Card</option>
                        {availableCards.map(c => (
                            <option key={c.slot} value={c.slot}>{c.slot} ({c.type})</option>
                        ))}
                    </TextField>

                    <TextField
                        select
                        size='small'
                        disabled={!selectedCard || hwLoading}
                        value={selectedPort}
                        onChange={(e) => setSelectedPort(e.target.value)}
                        SelectProps={{ native: true }}
                        sx={{ minWidth: 100 }}
                    >
                        <option value="">Port</option>
                        {selectedCard && availableCards.find(c => String(c.slot) === String(selectedCard)) &&
                            [...Array(availableCards.find(c => String(c.slot) === String(selectedCard)).ports)].map((_, i) => (
                                <option key={i + 1} value={i + 1}>{i + 1}</option>
                            ))
                        }
                    </TextField>

                    <Button
                        variant='contained'
                        startIcon={loading ? <CircularProgress size={20} color='inherit' /> : <i className='ri-refresh-line' />}
                        onClick={() => fetchAllOnus()}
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
                        Scan
                    </Button>
                </Box>
            </Grid>

            {/* Filters & Stats */}
            <Grid item xs={12}>
                <Card>
                    <CardContent sx={{ p: 4, display: 'flex', gap: 4, alignItems: 'center', justifyContent: 'space-between' }}>
                        <TextField
                            size='small'
                            placeholder='Search by SN, OLT, or Index...'
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            sx={{ minWidth: 400 }}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position='start'>
                                        <i className='ri-search-line' />
                                    </InputAdornment>
                                )
                            }}
                        />
                        <Box sx={{ display: 'flex', gap: 6 }}>
                            <Box sx={{ textAlign: 'center' }}>
                                <Typography variant='h6' sx={{
                                    background: 'var(--tanstack-gradient)',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent',
                                    fontWeight: 800
                                }}>
                                    {onus.length}
                                </Typography>
                                <Typography variant='caption' fontWeight={600}>TOTAL ONU</Typography>
                            </Box>
                            <Box sx={{ textAlign: 'center' }}>
                                <Typography variant='h6' color='success.main'>{onus.filter(o => o.phase?.toLowerCase() === 'working').length}</Typography>
                                <Typography variant='caption' fontWeight={600}>WORKING</Typography>
                            </Box>
                            <Box sx={{ textAlign: 'center' }}>
                                <Typography variant='h6' color='error.main'>{onus.filter(o => o.phase?.toLowerCase() === 'offline').length}</Typography>
                                <Typography variant='caption' fontWeight={600}>OFFLINE</Typography>
                            </Box>
                            <Box sx={{ textAlign: 'center' }}>
                                <Typography variant='h6' color='info.main'>{onus.filter(o => !['working', 'offline'].includes(o.phase?.toLowerCase())).length}</Typography>
                                <Typography variant='caption' fontWeight={600}>OTHER PHASE</Typography>
                            </Box>
                        </Box>
                    </CardContent>
                </Card>
            </Grid>

            <Grid item xs={12}>
                <Card sx={{ border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
                    <TableContainer component={Paper} sx={{ borderRadius: 1.5 }}>
                        <Table sx={{ minWidth: 900 }}>
                            <TableHead sx={{ bgcolor: 'action.hover' }}>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 600 }}>OLT</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>GPON ONU</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>TYPE</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>SERIAL NUMBER</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>STATUS</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>RX OLT (Signal)</TableCell>
                                    <TableCell sx={{ fontWeight: 600 }}>PHASE</TableCell>
                                    <TableCell align='right' sx={{ fontWeight: 600 }}>ACTION</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {loading ? (
                                    <TableRow>
                                        <TableCell colSpan={7} align="center" sx={{ py: 15 }}>
                                            <CircularProgress size={40} thickness={4} />
                                            <Typography variant='body2' sx={{ mt: 2 }} color='text.secondary'>Scanning All OLTs... Please wait.</Typography>
                                        </TableCell>
                                    </TableRow>
                                ) : paginatedOnus.map((onu, index) => (
                                    <TableRow key={index} hover>
                                        <TableCell>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                                <i className='ri-server-line' style={{ color: 'var(--primary-color)' }} />
                                                <Typography variant='body2' fontWeight={600}>{onu.olt_name}</Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label={onu.gpon_onu}
                                                size='small'
                                                sx={{
                                                    fontWeight: 600,
                                                    bgcolor: 'rgba(52, 152, 219, 0.1)',
                                                    color: 'primary.main'
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant='body2' fontWeight={600} color='text.secondary'>
                                                {onu.type || 'N/A'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant='body2' sx={{ fontFamily: 'monospace', bgcolor: 'action.selected', px: 2, py: 0.5, borderRadius: 0.5, display: 'inline-block' }}>
                                                {onu.sn}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: `${getStatusColor(onu.status)}.main` }} />
                                                <Typography variant='body2' fontWeight={500} sx={{ textTransform: 'capitalize' }}>
                                                    {onu.status}
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <i className='ri-pulse-line' style={{
                                                    color: onu.rx_olt === 'N/A' ? '#ccc' : parseFloat(onu.rx_olt) < -27 ? '#f44336' : '#4caf50'
                                                }} />
                                                <Typography
                                                    variant='body2'
                                                    fontWeight={600}
                                                    sx={{
                                                        color: onu.rx_olt === 'N/A' ? 'text.disabled' : parseFloat(onu.rx_olt) < -27 ? 'error.main' : 'success.main'
                                                    }}
                                                >
                                                    {onu.rx_olt}
                                                </Typography>
                                            </Box>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant='body2' color='text.secondary'>{onu.phase}</Typography>
                                        </TableCell>
                                        <TableCell align='right'>
                                            <Button
                                                size='small'
                                                variant='tonal'
                                                color='info'
                                                startIcon={<i className='ri-settings-4-line' />}
                                                onClick={() => fetchOnuDetails(onu)}
                                            >
                                                Manage
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {!loading && onus.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={7} align="center" sx={{ py: 15 }}>
                                            <i className='ri-list-check-3' style={{ fontSize: '3.5rem', opacity: 0.2, display: 'block', marginBottom: '1rem' }} />
                                            <Typography variant='h6' color='text.secondary'>Pilih OLT untuk Memulai</Typography>
                                            <Typography variant='body2' color='text.disabled'>Silakan pilih OLT di atas atau klik "All OLTs" kemudian tekan Refresh untuk melihat data.</Typography>
                                        </TableCell>
                                    </TableRow>
                                )}
                                {!loading && onus.length > 0 && filteredOnus.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={7} align="center" sx={{ py: 15 }}>
                                            <i className='ri-search-eye-line' style={{ fontSize: '3.5rem', opacity: 0.2, display: 'block', marginBottom: '1rem' }} />
                                            <Typography variant='h6' color='text.secondary'>No ONUs Found</Typography>
                                            <Typography variant='body2' color='text.disabled'>Try adjusting your search or refresh the list.</Typography>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                    <TablePagination
                        rowsPerPageOptions={[5, 10, 20, 30, 50, 100]}
                        component="div"
                        count={filteredOnus.length}
                        rowsPerPage={rowsPerPage}
                        page={page}
                        onPageChange={handleChangePage}
                        onRowsPerPageChange={handleChangeRowsPerPage}
                    />
                </Card>
            </Grid>

            {/* Manage ONU Details Modal */}
            <Dialog
                open={detailsModalOpen}
                onClose={() => setDetailsModalOpen(false)}
                maxWidth='sm'
                fullWidth
            >
                <DialogTitle>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <i className='ri-wifi-line' style={{ fontSize: '1.8rem', color: 'var(--primary-color)' }} />
                        <Box>
                            <Typography variant='h5'>ONU Details: {selectedOnu?.gpon_onu}</Typography>
                            <Typography variant='caption' sx={{ color: 'text.secondary', opacity: 0.8, display: 'block' }}>{selectedOnu?.olt_name} • {selectedOnu?.sn}</Typography>
                        </Box>
                    </Box>
                    <Chip
                        label={selectedOnu?.status?.toUpperCase()}
                        sx={{
                            background: 'var(--tanstack-gradient)',
                            color: '#fff',
                            fontWeight: 800,
                            boxShadow: 'var(--tanstack-glow)',
                            border: 'none',
                            height: 28
                        }}
                    />
                </DialogTitle>

                <DialogContent>
                    {detailsLoading ? (
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 15 }}>
                            <CircularProgress size={50} thickness={4} />
                            <Typography variant='h6' sx={{ mt: 4, letterSpacing: 2 }}>ANALYZING SIGNAL...</Typography>
                            <Typography variant='body2' color='text.secondary'>Retrieving wavelength data from OLT node</Typography>
                        </Box>
                    ) : onuDetails ? (
                        <Grid container spacing={6}>
                            {/* Section: General Info */}
                            <Grid item xs={12}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                                    <i className='ri-information-line' style={{ color: 'var(--primary-color)' }} />
                                    <Typography variant='subtitle2' sx={{ fontWeight: 800, letterSpacing: 1, color: 'primary.main' }}>
                                        SYSTEM METRICS
                                    </Typography>
                                </Box>
                                <Box className="futuristic-divider" />
                            </Grid>

                            <Grid item xs={12}>
                                <Grid container spacing={4}>
                                    {[
                                        { label: 'ONU NAME', value: onuDetails.name || '-', icon: 'ri-user-line' },
                                        { label: 'DESCRIPTION', value: onuDetails.description || '-', icon: 'ri-file-list-2-line' },
                                        { label: 'STATE', value: onuDetails.state || '-', icon: 'ri-pulse-line', highlight: true },
                                        { label: 'DISTANCE', value: onuDetails.distance || '-', icon: 'ri-map-pin-line' },
                                        { label: 'UPTIME', value: onuDetails.duration || '-', icon: 'ri-time-line' }
                                    ].map((item, idx) => (
                                        <Grid item xs={idx < 2 ? 6 : 4} key={idx}>
                                            <Box className="wifi-data-item">
                                                <Typography variant='caption' sx={{ color: 'text.disabled', display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <i className={item.icon} style={{ fontSize: '12px' }} />
                                                    {item.label}
                                                </Typography>
                                                <Typography variant='body1' sx={{ fontWeight: item.highlight ? 800 : 500, color: item.highlight ? 'success.main' : 'text.primary' }}>
                                                    {item.value}
                                                </Typography>
                                            </Box>
                                        </Grid>
                                    ))}
                                </Grid>
                            </Grid>

                            {/* Section: WAN / Network */}
                            <Grid item xs={12} sx={{ mt: 2 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                                    <i className='ri-global-line' style={{ color: 'var(--primary-color)' }} />
                                    <Typography variant='subtitle2' sx={{ fontWeight: 800, letterSpacing: 1, color: 'primary.main' }}>
                                        NETWORK TOPOLOGY (WAN)
                                    </Typography>
                                </Box>
                                <Box className="futuristic-divider" />
                            </Grid>

                            <Grid item xs={12}>
                                <Grid container spacing={4}>
                                    <Grid item xs={6}>
                                        <Box className="wifi-data-item">
                                            <Typography variant='caption' color='text.disabled'>PPPoE AUTHENTICATION</Typography>
                                            <Typography variant='h6' sx={{ color: 'info.main', fontWeight: 800 }}>{onuDetails.username || '-'}</Typography>
                                        </Box>
                                    </Grid>
                                    <Grid item xs={6}>
                                        <Box className="wifi-data-item">
                                            <Typography variant='caption' color='text.disabled'>WAN INTERFACE STATUS</Typography>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                                <Box sx={{
                                                    width: 10,
                                                    height: 10,
                                                    borderRadius: '50%',
                                                    bgcolor: onuDetails.wan_status?.toLowerCase().includes('connected') ? 'success.main' : 'error.main',
                                                    boxShadow: `0 0 10px ${onuDetails.wan_status?.toLowerCase().includes('connected') ? 'rgba(76, 175, 80, 0.5)' : 'rgba(244, 67, 54, 0.5)'}`
                                                }} />
                                                <Typography variant='body1' sx={{ fontWeight: 700, textTransform: 'uppercase' }}>
                                                    {onuDetails.wan_status || 'DISCONNECTED'}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </Grid>
                                    {[
                                        { label: 'VIRTUAL IP', value: onuDetails.current_ip || '-', color: 'primary.main' },
                                        { label: 'MAC PROTOCOL', value: onuDetails.mac_address || '-' },
                                        { label: 'VLAN TRUNK', value: onuDetails.cvlan || '-' },
                                        { label: 'GATEWAY NODE', value: onuDetails.current_gateway || '-' }
                                    ].map((item, idx) => (
                                        <Grid item xs={6} key={idx}>
                                            <Box className="wifi-data-item">
                                                <Typography variant='caption' color='text.disabled'>{item.label}</Typography>
                                                <Typography variant='body1' sx={{ fontWeight: 600, color: item.color || 'text.primary' }}>{item.value}</Typography>
                                            </Box>
                                        </Grid>
                                    ))}
                                    <Grid item xs={12}>
                                        <Box className="wifi-data-item" sx={{ bgcolor: 'rgba(59, 130, 246, 0.03)' }}>
                                            <Typography variant='caption' color='text.disabled'>PRIMARY/SECONDARY DNS</Typography>
                                            <Typography variant='body2' sx={{ fontFamily: 'monospace', color: 'info.main' }}>
                                                {onuDetails.dns_primary || '0.0.0.0'} // {onuDetails.dns_secondary || '0.0.0.0'}
                                            </Typography>
                                        </Box>
                                    </Grid>
                                </Grid>
                            </Grid>
                        </Grid>
                    ) : (
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 10 }}>
                            <i className='ri-error-warning-line' style={{ fontSize: '3rem', color: 'rgba(255,255,255,0.1)' }} />
                            <Typography variant='body2' sx={{ mt: 2 }}>Establishing connection to OLT node failed.</Typography>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button
                        onClick={() => setDetailsModalOpen(false)}
                        variant="outlined"
                        sx={{ borderRadius: 2, px: 8, color: 'text.secondary', borderColor: 'rgba(255,255,255,0.1)' }}
                    >
                        CLOSE TERMINAL
                    </Button>
                </DialogActions>
            </Dialog>
        </Grid>
    )
}

export default AllONUPage

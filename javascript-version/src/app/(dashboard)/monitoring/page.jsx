'use client'

import { useState, useEffect } from 'react'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Paper from '@mui/material/Paper'
import Chip from '@mui/material/Chip'

const MonitoringPage = () => {
    const [olts, setOlts] = useState([])
    const [mikrotiks, setMikrotiks] = useState([])
    const [loading, setLoading] = useState(true)

    const fetchData = async () => {
        try {
            const [oltRes, mkRes] = await Promise.all([
                fetch('http://localhost:8000/olts'),
                fetch('http://localhost:8000/mikrotiks')
            ])

            if (oltRes.ok) setOlts(await oltRes.json())
            if (mkRes.ok) setMikrotiks(await mkRes.json())
        } catch (error) {
            console.error('Error fetching devices:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchData()
        const interval = setInterval(fetchData, 10000) // Refresh every 10s for better realtime feel
        return () => clearInterval(interval)
    }, [])

    const getStatusChip = (status) => {
        let color = 'secondary'
        if (status === 'Online') color = 'success'
        if (status === 'Offline') color = 'error'
        return <Chip label={status || 'Unknown'} color={color} size='small' variant='tonal' />
    }

    return (
        <Grid container spacing={6}>
            <Grid item xs={12}>
                <Typography variant='h4'>Device Monitoring</Typography>
            </Grid>

            {/* OLT Table */}
            <Grid item xs={12}>
                <Card>
                    <CardHeader title='OLT Devices' sx={{ pb: 2 }} action={<Chip label="Live" color="success" size="small" variant="tonal" />} />
                    <TableContainer component={Paper}>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Name</TableCell>
                                    <TableCell>IP Address</TableCell>
                                    <TableCell>Type</TableCell>
                                    <TableCell>Status</TableCell>
                                    <TableCell>Last Checked</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {olts.length > 0 ? olts.map((olt) => (
                                    <TableRow key={olt.id}>
                                        <TableCell>{olt.name}</TableCell>
                                        <TableCell>{olt.ip_address}</TableCell>
                                        <TableCell>{olt.type}</TableCell>
                                        <TableCell>{getStatusChip(olt.status)}</TableCell>
                                        <TableCell>{olt.last_checked ? new Date(olt.last_checked).toLocaleString() : '-'}</TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={5} align="center">
                                            {loading ? 'Loading...' : 'No OLT devices found.'}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Card>
            </Grid>

            {/* Mikrotik Table */}
            <Grid item xs={12}>
                <Card>
                    <CardHeader title='Mikrotik Devices' sx={{ pb: 2 }} />
                    <TableContainer component={Paper}>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Name</TableCell>
                                    <TableCell>IP Address</TableCell>
                                    <TableCell>API Port</TableCell>
                                    <TableCell>Status</TableCell>
                                    <TableCell>Last Checked</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {mikrotiks.length > 0 ? mikrotiks.map((mk) => (
                                    <TableRow key={mk.id}>
                                        <TableCell>{mk.name}</TableCell>
                                        <TableCell>{mk.ip_address}</TableCell>
                                        <TableCell>{mk.api_port}</TableCell>
                                        <TableCell>{getStatusChip(mk.status)}</TableCell>
                                        <TableCell>{mk.last_checked ? new Date(mk.last_checked).toLocaleString() : '-'}</TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={5} align="center">
                                            {loading ? 'Loading...' : 'No Mikrotik devices found.'}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Card>
            </Grid>
        </Grid>
    )
}

export default MonitoringPage

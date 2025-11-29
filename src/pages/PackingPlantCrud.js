// src/pages/PackingPlantCrud.js

import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import UnitSelector from '../components/UnitSelector';

const API_URL = 'http://localhost:5000/api/packing-plant/laporan';
const UNITS_URL = 'http://localhost:5000/api/units';
const PAGE_GROUP_NAME = 'Packing Plant';

const PackingPlantCrud = () => {
    // State untuk Form Input
    const [formData, setFormData] = useState({
        tanggal: new Date().toISOString().split('T')[0],
        id_unit: '',
        ton_muat: '',
        target: 150,
        target_rkp: 5000,
    });
    
    // State untuk Tabel Laporan
    const [laporan, setLaporan] = useState([]);
    const [units, setUnits] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState('');

    // State untuk Filter BARU
    const [filterUnitId, setFilterUnitId] = useState('');
    const [filterDate, setFilterDate] = useState('');

    useEffect(() => {
        fetchUnits();
        fetchAllLaporan();
    }, []);

    // --- FETCH DATA ---
    const fetchUnits = async () => {
        try {
            const res = await axios.get(UNITS_URL);
            // Filter unit hanya untuk grup Packing Plant di frontend
            const ppGroupUnits = res.data.filter(unit => unit.group_name === PAGE_GROUP_NAME);
            setUnits(ppGroupUnits);
        } catch (err) {
            console.error('Error fetching units:', err);
            setError('Gagal memuat daftar unit kerja.');
        }
    };

    const fetchAllLaporan = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API_URL}/all`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setLaporan(res.data);
            setIsLoading(false);
        } catch (err) {
            console.error('Error fetching all reports:', err);
            setError('Gagal memuat semua laporan. Pastikan Anda sudah login sebagai admin.');
            setIsLoading(false);
        }
    };
    
    // --- HANDLER ---
    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleUnitSelect = (unitId) => {
        setFormData({ ...formData, id_unit: unitId });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage('');
        
        if (!formData.id_unit) {
            return setError('Unit Kerja wajib diisi.');
        }
        
        try {
            const token = localStorage.getItem('token');
            const dataToSend = {
                ...formData,
                id_unit: parseInt(formData.id_unit),
                ton_muat: parseFloat(formData.ton_muat),
                target: parseFloat(formData.target),
                target_rkp: parseFloat(formData.target_rkp),
            };

            if (editingId) {
                await axios.put(`${API_URL}/${editingId}`, dataToSend, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                setSuccessMessage('Laporan berhasil diperbarui!');
            } else {
                await axios.post(API_URL, dataToSend, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                setSuccessMessage('Laporan berhasil ditambahkan!');
            }
            
            // Reset form dan refresh data
            setEditingId(null);
            setFormData({
                tanggal: new Date().toISOString().split('T')[0],
                id_unit: '',
                ton_muat: '',
                target: 150,
                target_rkp: 5000,
            });
            fetchAllLaporan();

        } catch (err) {
            const msg = err.response?.data?.message || 'Terjadi kesalahan saat menyimpan data.';
            setError(msg);
            console.error(err);
        }
    };
    
    const handleEdit = (laporanItem) => {
        setEditingId(laporanItem.id_laporan);
        setFormData({
            tanggal: laporanItem.tanggal.split('T')[0],
            id_unit: laporanItem.id_unit.toString(),
            ton_muat: laporanItem.ton_muat.toString(),
            target: laporanItem.target.toString(),
            target_rkp: laporanItem.target_rkp.toString(),
        });
        setSuccessMessage('');
        setError(null);
        window.scrollTo(0, 0); // Gulir ke atas untuk memudahkan edit
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Yakin ingin menghapus laporan ini?')) return;
        try {
            const token = localStorage.getItem('token');
            await axios.delete(`${API_URL}/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setSuccessMessage('Laporan berhasil dihapus!');
            fetchAllLaporan();
        } catch (err) {
            setError('Gagal menghapus laporan.');
            console.error('Error deleting report:', err);
        }
    };

    // --- FILTERED DATA (MEMOIZED) ---
    const filteredLaporan = useMemo(() => {
        if (!laporan) return [];

        let filtered = laporan;

        // 1. Filter berdasarkan Unit Kerja
        if (filterUnitId) {
            filtered = filtered.filter(item => item.id_unit.toString() === filterUnitId);
        }

        // 2. Filter berdasarkan Tanggal
        if (filterDate) {
            filtered = filtered.filter(item => {
                // Konversi tanggal DB (e.g., "2025-10-29T17:00:00.000Z") ke format YYYY-MM-DD
                const dbDate = item.tanggal.split('T')[0];
                return dbDate === filterDate;
            });
        }
        
        return filtered;
    }, [laporan, filterUnitId, filterDate]);


    // --- RENDER ---
    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <h1 className="text-3xl font-bold text-gray-900 mb-6 border-b pb-2">
                Input Data Kinerja {PAGE_GROUP_NAME}
            </h1>

            {/* Form Notifikasi */}
            {successMessage && <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative mb-4">{successMessage}</div>}
            {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4">{error}</div>}

            {/* FORM INPUT DATA */}
            <div className="bg-white p-6 rounded-xl shadow-lg mb-8">
                <h2 className="text-xl font-semibold mb-4 text-blue-600">{editingId ? 'Edit Laporan' : 'Tambah Laporan Baru'}</h2>
                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    {/* Input Tanggal */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Tanggal</label>
                        <input type="date" name="tanggal" value={formData.tanggal} onChange={handleChange} required className="mt-1 p-2 border border-gray-300 rounded-md w-full" />
                    </div>

                    {/* Unit Kerja Selector */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Unit Kerja</label>
                        <UnitSelector 
                            onSelect={handleUnitSelect} 
                            selectedUnit={formData.id_unit} 
                            allowedGroupName={PAGE_GROUP_NAME}
                            placeholder="Pilih Unit Kerja..."
                        />
                    </div>

                    {/* Ton Muat */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Ton Muat (Ton)</label>
                        <input type="number" name="ton_muat" value={formData.ton_muat} onChange={handleChange} required className="mt-1 p-2 border border-gray-300 rounded-md w-full" step="0.01" />
                    </div>
                    
                    {/* Target Harian */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Target Harian (Ton)</label>
                        <input type="number" name="target" value={formData.target} onChange={handleChange} required className="mt-1 p-2 border border-gray-300 rounded-md w-full" step="0.01" />
                    </div>

                    {/* Target RKAP Bulanan */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Target RKAP Bulanan (Ton)</label>
                        <input type="number" name="target_rkp" value={formData.target_rkp} onChange={handleChange} required className="mt-1 p-2 border border-gray-300 rounded-md w-full" step="0.01" />
                    </div>

                    {/* Tombol Submit */}
                    <div className="col-span-1 md:col-span-3 pt-6">
                        <button type="submit" className={`w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${editingId ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-blue-600 hover:bg-blue-700'} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}>
                            {editingId ? 'Update Laporan' : 'Simpan Laporan'}
                        </button>
                        {editingId && (
                            <button type="button" onClick={() => setEditingId(null)} className="mt-2 w-full py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                                Batal Edit
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {/* DAFTAR LAPORAN TERSIMPAN */}
            <div className="bg-white p-6 rounded-xl shadow-lg">
                <h2 className="text-xl font-semibold mb-4 text-gray-800">Daftar Laporan Tersimpan</h2>

                {/* AREA FILTER BARU */}
                <div className="flex flex-col sm:flex-row gap-4 mb-4 p-4 border rounded-md bg-gray-50">
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700">Filter Unit Kerja:</label>
                        <select
                            value={filterUnitId}
                            onChange={(e) => setFilterUnitId(e.target.value)}
                            className="mt-1 p-2 border border-gray-300 rounded-md w-full"
                        >
                            <option value="">-- Semua Unit --</option>
                            {units.map(unit => (
                                <option key={unit.id_unit} value={unit.id_unit}>
                                    {unit.nama_unit}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-gray-700">Filter Tanggal:</label>
                        <input
                            type="date"
                            value={filterDate}
                            onChange={(e) => setFilterDate(e.target.value)}
                            className="mt-1 p-2 border border-gray-300 rounded-md w-full"
                        />
                    </div>
                </div>
                {/* AKHIR AREA FILTER */}
                
                {isLoading ? (
                    <p className="text-center text-blue-600">Memuat data laporan...</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Unit Kerja</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ton Muat</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Target Harian</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">RKAP Bulanan</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredLaporan.map((item) => (
                                    <tr key={item.id_laporan} className={editingId === item.id_laporan ? 'bg-yellow-50' : ''}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {new Date(item.tanggal).toLocaleDateString('id-ID')}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                            {item.nama_unit}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                            {item.ton_muat}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                            {item.target}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                            {item.target_rkp}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                            <button onClick={() => handleEdit(item)} className="text-indigo-600 hover:text-indigo-900">
                                                Edit
                                            </button>
                                            <button onClick={() => handleDelete(item.id_laporan)} className="text-red-600 hover:text-red-900">
                                                Hapus
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {filteredLaporan.length === 0 && (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-4 text-center text-gray-500">
                                            Tidak ada laporan yang ditemukan.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default PackingPlantCrud;
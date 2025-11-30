import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const API_URL = 'http://localhost:5000/api';
const REPORT_API = 'laporan'; // Merujuk ke LaporanHarian

// State awal untuk data laporan harian
const initialFormData = {
    tanggal: new Date().toISOString().split('T')[0],
    id_unit: '',
    produksi_ton: 0,
    jam_operasi: 0,
    h_proses: 0, h_listrik: 0, h_mekanik: 0, h_operator: 0, h_hujan: 0, h_kapal: 0, h_pmc: 0, id_laporan: null,
};

const CrudPage = ({ unitGroup }) => {
    const { user, isAdmin } = useAuth();
    const [units, setUnits] = useState([]);
    const [laporan, setLaporan] = useState([]);
    const [formData, setFormData] = useState(initialFormData);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditMode, setIsEditMode] = useState(false);

    // State Filter BARU
    const [filterUnitId, setFilterUnitId] = useState('');
    const [filterDate, setFilterDate] = useState('');

    // State Notifikasi
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);

    // Tentukan Unit Group Filter
    const allowedGroupName = unitGroup === 'pabrik' ? 'Pabrik' : unitGroup === 'bks' ? 'BKS' : undefined;

    // Perhitungan Total
    const totalHambatan = parseFloat(formData.h_proses || 0) + parseFloat(formData.h_listrik || 0) + parseFloat(formData.h_mekanik || 0) + parseFloat(formData.h_operator || 0) + parseFloat(formData.h_hujan || 0) + parseFloat(formData.h_kapal || 0) + parseFloat(formData.h_pmc || 0);

    const totalWaktu = parseFloat(formData.jam_operasi || 0) + totalHambatan;

    // --- LOGIKA FILTERING TABEL (useMemo) ---
    const filteredLaporan = useMemo(() => {
        if (!laporan) return [];

        let filtered = laporan;

        const validUnitIds = new Set(units.map(u => u.id_unit.toString()));
        filtered = filtered.filter(item => validUnitIds.has(item.id_unit.toString()));

        if (filterUnitId) {
            filtered = filtered.filter(item => item.id_unit.toString() === filterUnitId);
        }

        if (filterDate) {
            filtered = filtered.filter(item => item.tanggal.split('T')[0] === filterDate);
        }

        return filtered;
    }, [laporan, filterUnitId, filterDate, units]);


    // --- UTILITY FUNGSI DOWNLOAD ---
    const exportToCSV = () => {
        if (filteredLaporan.length === 0) {
            return alert("Tidak ada data untuk diekspor.");
        }

        const headers = [
            "Tanggal", "Unit Kerja", "Produksi (Ton)", "Jam Operasi", "Total Hambatan",
            "Hambatan Proses", "Hambatan Listrik", "Hambatan Mekanik", "Hambatan Operator",
            "Hambatan Hujan", "Hambatan Kapal", "Hambatan PMC"
        ];

        const csvRows = filteredLaporan.map(item => {
            const unitName = getUnitName(item.id_unit);

            // === FIX UTAMA: gunakan tanggal asli === //
            const date = new Date(item.tanggal);
            const fixedDate =
                `${String(date.getDate()).padStart(2, '0')}-` +
                `${String(date.getMonth() + 1).padStart(2, '0')}-` +
                `${date.getFullYear()}`;

            return [
                `"${fixedDate}"`,
                `"${unitName}"`,
                item.produksi_ton,
                item.jam_operasi,
                item.total_hambatan,
                item.h_proses,
                item.h_listrik,
                item.h_mekanik,
                item.h_operator,
                item.h_hujan,
                item.h_kapal,
                item.h_pmc
            ].join(',');
        });

        const csvContent = [headers.join(','), ...csvRows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.setAttribute(
            "download",
            `Laporan_Produksi_${allowedGroupName || 'Global'}_${new Date().toLocaleDateString('id-ID').replace(/\//g, '-')}.csv`
        );

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };





    // --- HANDLERS ---

    const handleChange = (e) => {
        const { name, value, type } = e.target;
        const val = (type === 'number' || name.startsWith('h_') || name === 'produksi_ton' || name === 'jam_operasi')
            ? parseFloat(value) || 0
            : value;
        setFormData(prev => ({ ...prev, [name]: val }));
    };

    const handleEdit = (laporanData) => {
        setFormData({
            ...laporanData,
            tanggal: laporanData.tanggal.split('T')[0],
            id_laporan: laporanData.id_laporan,
            id_unit: laporanData.id_unit.toString(),
            // Memastikan semua kolom numerik diubah ke string untuk ditampilkan di input form
            produksi_ton: laporanData.produksi_ton?.toString() || '0',
            jam_operasi: laporanData.jam_operasi?.toString() || '0',
            h_proses: laporanData.h_proses?.toString() || '0',
            h_listrik: laporanData.h_listrik?.toString() || '0',
            h_mekanik: laporanData.h_mekanik?.toString() || '0',
            h_operator: laporanData.h_operator?.toString() || '0',
            h_hujan: laporanData.h_hujan?.toString() || '0',
            h_kapal: laporanData.h_kapal?.toString() || '0',
            h_pmc: laporanData.h_pmc?.toString() || '0',
        });
        setIsEditMode(true);
        setSuccessMessage(null);
        setError(null);
        window.scrollTo(0, 0);
    };

    const handleCancelEdit = () => {
        setFormData(initialFormData);
        setIsEditMode(false);
    };

    // --- FETCH DATA ---
    const fetchMasterData = async () => {
        try {
            const unitsRes = await axios.get(`${API_URL}/units`);

            let filteredUnits = unitsRes.data;
            if (allowedGroupName) {
                filteredUnits = filteredUnits.filter(unit => unit.group_name === allowedGroupName);
            }

            setUnits(filteredUnits);
            if (filteredUnits.length > 0 && !formData.id_unit) {
                setFormData(prev => ({ ...prev, id_unit: filteredUnits[0].id_unit.toString() }));
            }
        } catch (error) {
            console.error('Error fetching master data:', error);
            setError('Gagal memuat unit kerja.');
        }
    };

    const fetchLaporan = async () => {
        if (!isAdmin) { setIsLoading(false); return; }
        setIsLoading(true);
        try {
            const res = await axios.get(`${API_URL}/${REPORT_API}/all`);
            setLaporan(res.data);
            setIsLoading(false);
        } catch (error) {
            console.error('Error fetching reports:', error.response?.data);
            setError('Gagal memuat daftar laporan. (Anda harus login sebagai Admin)');
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchMasterData();
        if (user) { fetchLaporan(); } else { setIsLoading(false); }
    }, [user, isAdmin]);

    // --- CRUD OPERATION HANDLERS ---

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);

        if (!formData.id_unit) { return setError("Silakan pilih Unit Kerja."); }

        // SANITASI DATA KRITIS: Konversi semua nilai numerik sebelum dikirim
        const dataToSend = {
            // Kolom Non-Numerik/Key
            tanggal: formData.tanggal,
            id_unit: formData.id_unit,
            id_laporan: formData.id_laporan,

            // Kolom Numerik (9 field)
            produksi_ton: parseFloat(formData.produksi_ton) || 0,
            jam_operasi: parseFloat(formData.jam_operasi) || 0,
            h_proses: parseFloat(formData.h_proses) || 0,
            h_listrik: parseFloat(formData.h_listrik) || 0,
            h_mekanik: parseFloat(formData.h_mekanik) || 0,
            h_operator: parseFloat(formData.h_operator) || 0,
            h_hujan: parseFloat(formData.h_hujan) || 0,
            h_kapal: parseFloat(formData.h_kapal) || 0,
            h_pmc: parseFloat(formData.h_pmc) || 0,
        };

        try {
            if (isEditMode) {
                await axios.put(`${API_URL}/${REPORT_API}/${formData.id_laporan}`, dataToSend);
                setSuccessMessage('Laporan berhasil diperbarui!');
            }
            else {
                await axios.post(`${API_URL}/${REPORT_API}`, dataToSend);
                setSuccessMessage('Laporan berhasil ditambahkan!');
            }

            setFormData(initialFormData);
            setIsEditMode(false);
            fetchLaporan();

        } catch (error) {
            console.error('Error submitting report:', error.response?.data);
            // Memberikan pesan error spesifik dari backend (ER_DUP_ENTRY)
            setError(error.response?.data?.message || 'Gagal menyimpan laporan. Cek konsol untuk detail.');
        }
    };

    const handleDelete = async (id_laporan) => {
        if (window.confirm('Anda yakin ingin menghapus laporan ini? Tindakan ini tidak dapat dibatalkan.')) {
            setError(null);
            setSuccessMessage(null);
            try {
                await axios.delete(`${API_URL}/${REPORT_API}/${id_laporan}`);
                setSuccessMessage('Laporan berhasil dihapus.');
                fetchLaporan();
            } catch (error) {
                console.error('Error deleting report:', error.response?.data);
                setError('Gagal menghapus laporan.');
            }
        }
    };

    const getUnitName = (id) => units.find(u => u.id_unit.toString() === id.toString())?.nama_unit || 'N/A';

    // --- RENDERING FORM INPUT HELPER ---
    const renderFormInput = (label, name, type = 'number', step = '0.01', disabled = false) => (
        <div className="flex flex-col">
            <label htmlFor={name} className="text-sm font-medium text-gray-700 mb-1">{label}</label>
            <input
                id={name}
                type={type}
                name={name}
                value={formData[name]?.toString() || ''}
                onChange={handleChange}
                required
                className="p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                min={type === 'number' ? "0" : undefined}
                step={step}
                disabled={disabled}
            />
        </div>
    );

    // --- KOMPONEN UTAMA ---
    const pageTitle = (isEditMode ? '🛠️ Edit Data Laporan Harian' : `➕ Input Data Laporan Harian Baru (${allowedGroupName ? allowedGroupName.toUpperCase() : 'SEMUA UNIT'})`);

    return (
        <div className="min-h-screen bg-gray-50 p-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-8 border-b pb-2">
                {pageTitle}
            </h1>

            {/* Notifikasi */}
            {successMessage && <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative mb-4">{successMessage}</div>}
            {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4">{error}</div>}

            {/* BAGIAN FORM INPUT (CREATE & UPDATE) */}
            <div className="bg-white p-6 rounded-xl shadow-lg mb-10">
                <form onSubmit={handleSubmit}>

                    {/* BAGIAN UMUM */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                        {renderFormInput('Tanggal', 'tanggal', 'date', null, isEditMode)}

                        {/* Dropdown Unit Kerja */}
                        <div className="flex flex-col">
                            <label className="text-sm font-medium text-gray-700 mb-1">Unit Kerja</label>
                            <select
                                name="id_unit"
                                value={formData.id_unit.toString()}
                                onChange={handleChange}
                                required
                                className="p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                disabled={isEditMode}
                            >
                                <option value="" disabled>Pilih Unit</option>
                                {units.map(u => (
                                    <option key={u.id_unit} value={u.id_unit}>{u.nama_unit}</option>
                                ))}
                            </select>
                        </div>

                        {renderFormInput('Produksi (TON)', 'produksi_ton', 'number', '0.01')}
                        {renderFormInput('Jam Operasi (Jam)', 'jam_operasi', 'number', '0.01')}
                    </div>

                    <h3 className="text-lg font-semibold text-blue-700 mb-4 border-t pt-4">Input Jam Hambatan</h3>

                    {/* BAGIAN HAMBATAN */}
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-6">
                        {renderFormInput('Proses', 'h_proses', 'number', '0.01')}
                        {renderFormInput('Listrik', 'h_listrik', 'number', '0.01')}
                        {renderFormInput('Mekanik', 'h_mekanik', 'number', '0.01')}
                        {renderFormInput('Operator', 'h_operator', 'number', '0.01')}
                        {renderFormInput('Hujan', 'h_hujan', 'number', '0.01')}
                        {renderFormInput('Kapal', 'h_kapal', 'number', '0.01')}
                        {renderFormInput('PMC', 'h_pmc', 'number', '0.01')}
                    </div>

                    {/* TOTAL PERHITUNGAN OTOMATIS */}
                    <div className="flex justify-between items-center bg-gray-100 p-4 rounded-lg border-l-4 border-blue-500">
                        <p className="font-semibold text-gray-700">Total Jam Hambatan:</p>
                        <p className="text-lg font-bold text-red-600">{totalHambatan.toFixed(2)} Jam</p>

                        <p className="font-semibold text-gray-700">Total Waktu (Operasi + Hambatan):</p>
                        <p className="text-lg font-bold text-green-600">{totalWaktu.toFixed(2)} Jam</p>
                    </div>

                    {/* TOMBOL SUBMIT */}
                    <div className="mt-8 flex space-x-4 justify-end">
                        <button
                            type="submit"
                            className={`px-6 py-3 text-white rounded-lg font-semibold transition duration-200 ${isEditMode ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                        >
                            {isEditMode ? 'Perbarui Laporan' : 'Simpan Laporan'}
                        </button>
                        {isEditMode && (
                            <button
                                type="button"
                                onClick={handleCancelEdit}
                                className="px-6 py-3 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400"
                            >
                                Batalkan Edit
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {/* BAGIAN DAFTAR LAPORAN (READ & DELETE) */}
            <div className="bg-white p-6 rounded-xl shadow-lg">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-gray-800 mb-0 mt-0">Daftar Laporan Harian Tersimpan</h2>

                    {/* TOMBOL DOWNLOAD BARU DITEMPATKAN DI SINI */}
                    <button
                        onClick={exportToCSV}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-700 transition duration-150 flex items-center space-x-2 disabled:opacity-50"
                        disabled={filteredLaporan.length === 0}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                        <span>Download Data (.CSV)</span>
                    </button>
                </div>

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
                    <p className="text-center p-8">Memuat data laporan...</p>
                ) : (
                    <div className="overflow-x-auto bg-white rounded-xl shadow-lg">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Unit</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Produksi (TON)</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Jam Operasi</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Hambatan</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredLaporan.map((l) => (
                                    <tr key={l.id_laporan} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{new Date(l.tanggal).toLocaleDateString('id-ID', {
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric'
                                        }).replace(/\./g, '')}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{getUnitName(l.id_unit)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{parseFloat(l.produksi_ton).toFixed(2)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{parseFloat(l.jam_operasi).toFixed(2)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-red-500 font-semibold">{parseFloat(l.total_hambatan).toFixed(2)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium space-x-2">
                                            <button onClick={() => handleEdit(l)} className="text-blue-600 hover:text-blue-800 bg-blue-50 px-3 py-1 rounded-md text-xs font-semibold transition">Edit</button>
                                            <button onClick={() => handleDelete(l.id_laporan)} className="text-red-600 hover:text-red-800 bg-red-50 px-3 py-1 rounded-md text-xs font-semibold transition">Hapus</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CrudPage;
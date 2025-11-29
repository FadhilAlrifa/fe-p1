// src/pages/DashboardPage.js (MODIFIED)

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
// Hapus import { PabrikUnits, BKSUnits } karena kita pakai groupName string

import UnitSelector from '../components/UnitSelector';
import DailyChart from '../components/DailyChart';         
import HambatanPieChart from '../components/HambatanPieChart'; 
import MonthlyChart from '../components/MonthlyChart';     

const API_URL = 'http://localhost:5000/api';

const DashboardPage = ({ unitGroup }) => { 
    const today = new Date();
    const { logout, user, isAdmin } = useAuth();
    const navigate = useNavigate();
    
    // States utama
    const [selectedUnit, setSelectedUnit] = useState(null);
    const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(today.getFullYear());
    
    // State tambahan untuk menyimpan semua unit yang diizinkan (agar bisa lookup nama)
    const [allowedUnitsList, setAllowedUnitsList] = useState([]); // <-- BARU
    
    const [dashboardData, setDashboardData] = useState({ 
        dailyReport: [], 
        monthlyReport: [],
        totalProductionMTD: 0 
    });
    
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);

    const monthNames = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni", 
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const availableYears = [2025, 2024, 2023]; 

    // --- LOGOUT HANDLER ---
    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    // --- FUNGSI FETCH MASTER DATA (Untuk lookup nama unit) ---
    useEffect(() => {
        const fetchUnitsList = async () => {
            try {
                const res = await axios.get(`${API_URL}/units`);
                
                // Simpan daftar lengkap (atau yang sudah difilter)
                const groupName = unitGroup === 'pabrik' ? 'Pabrik' : unitGroup === 'bks' ? 'BKS' : 'Global';
                let filteredUnits = res.data;
                if (groupName !== 'Global') {
                    filteredUnits = res.data.filter(unit => unit.group_name === groupName);
                }
                
                setAllowedUnitsList(filteredUnits);
            } catch (err) {
                console.error("Gagal fetch unit master:", err);
            }
        };
        fetchUnitsList();
    }, [unitGroup]);


    // --- FUNGSI PENGAMBILAN DATA DASHBOARD ---
    useEffect(() => {
        if (selectedUnit && selectedYear && selectedMonth) {
            setIsLoading(true);
            setError(null);
            
            // Panggil API dengan filter unit ID, tahun, dan bulan
            axios.get(`${API_URL}/dashboard/${selectedUnit}/${selectedYear}/${selectedMonth}`)
                 .then(res => {
                     setDashboardData(res.data);
                     setIsLoading(false);
                 })
                 .catch(err => {
                     console.error("Gagal mengambil data dashboard:", err);
                     if (err.response && (err.response.status === 401 || err.response.status === 403)) {
                          handleLogout();
                          setError("Sesi kadaluarsa. Silakan login kembali.");
                     } else {
                          setError("Gagal memuat data dashboard. Cek log server.");
                     }
                     setIsLoading(false);
                 });
        } else {
            setDashboardData({ dailyReport: [], monthlyReport: [], totalProductionMTD: 0 });
        }
    }, [selectedUnit, selectedYear, selectedMonth, logout, navigate]);


    // --- LOGIC LOOKUP NAMA UNIT AKTIF ---
    const selectedUnitObject = allowedUnitsList.find(unit => unit.id_unit.toString() === selectedUnit);
    const selectedUnitName = selectedUnitObject ? selectedUnitObject.nama_unit : '';


    // --- FUNGSI HELPER (Rendering) ---
    const formatProductionValue = (value) => {
        const numericValue = parseFloat(value);
        const finalValue = isNaN(numericValue) ? 0 : numericValue;
        return finalValue.toLocaleString(undefined, { maximumFractionDigits: 0, minimumFractionDigits: 0 });
    };
    
    // Tentukan Judul dan Unit Group Filter String
    const allowedGroupName = unitGroup === 'pabrik' ? 'Pabrik' : unitGroup === 'bks' ? 'BKS' : undefined;
    const groupDisplay = allowedGroupName ? allowedGroupName : 'Global';

    const totalProduksiTitle = `${monthNames[selectedMonth - 1]} ${selectedYear}`;
    const hambatanChartTitle = `Total Hambatan ${monthNames[selectedMonth - 1]} ${selectedYear}`;

    
    // --- RENDERING UTAMA ---
    
    return (
        <div className="min-h-screen bg-gray-50 p-8">
            
            {/* ... (Header dan Kontrol Utama tetap sama) ... */}

            {/* 1. BARIS KONTROL UTAMA: KPI | Bulan/Tahun | Unit Kerja */}
            <div className="flex flex-col md:flex-row gap-4 mb-8 items-center justify-start">
                
                {/* A. TOTAL PRODUKSI KPI */}
                {!isLoading && (
                    <div className="bg-white p-3 rounded-lg shadow-md border-l-4 border-green-600 flex flex-col justify-center min-h-[80px]">
                        <p className="text-xs font-medium text-gray-500 uppercase flex items-center">
                            <span className="mr-1 text-base">🏢</span> 
                            {totalProduksiTitle}
                        </p>
                        <h2 className="text-xl font-bold text-gray-900">
                            {formatProductionValue(dashboardData.totalProductionMTD)}
                            <span className="text-xl font-bold text-blue-600 ml-1">TON</span>
                        </h2>
                    </div>
                )}
                
                {/* B. SELEKTOR BULAN DAN TAHUN */}
                <div className="bg-white p-4 rounded-xl shadow-lg border-l-4 border-blue-600 flex gap-3 items-center">
                    <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                        className="p-2 border rounded-md"
                    >
                        {monthNames.map((name, index) => (<option key={index + 1} value={index + 1}>{name}</option>))}
                    </select>
                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                        className="p-2 border rounded-md"
                    >
                        {availableYears.map(year => (<option key={year} value={year}>{year}</option>))}
                    </select>
                </div>
                
                {/* C. UNIT SELECTOR (Card Terakhir) */}
                <div className="bg-white p-4 rounded-xl shadow-lg border-l-4 border-yellow-600 flex items-center">
                    <label className="mr-2 text-sm font-medium text-gray-700">Pilih Unit:</label>
                    <UnitSelector 
                        onSelect={setSelectedUnit} 
                        selectedUnit={selectedUnit} 
                        allowedGroupName={allowedGroupName} // Pass Filter
                    />
                </div>
            </div>
            {/* Akhir BARIS KONTROL UTAMA */}

            
            {/* 2. AREA VISUALISASI CHART */}
            {selectedUnit && !isLoading && !error && (
                <div className="grid grid-cols-1 gap-6 mt-6">
                    
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        
                        <div className="lg:col-span-2">
                            <DailyChart 
                                dailyReport={dashboardData.dailyReport} 
                                unitGroup={unitGroup} 
                                unitName={selectedUnitName} // <-- PASS NAMA UNIT DI SINI
                            />
                        </div>

                        <div className="lg:col-span-1">
                            <HambatanPieChart 
                                hambatanSummary={dashboardData.hambatanSummary}
                                title={hambatanChartTitle} 
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1">
                        <MonthlyChart monthlyReport={dashboardData.monthlyReport} />
                    </div>
                </div>
            )}
            
            {/* Pesan jika belum ada unit yang dipilih */}
            {!selectedUnit && !isLoading && (
                <p className="text-center text-gray-500 mt-10 p-4 bg-yellow-100 rounded-lg border border-yellow-300">
                    Silakan pilih **Unit Kerja** untuk menampilkan data dashboard.
                </p>
            )}
        </div>
    );
};

export default DashboardPage;
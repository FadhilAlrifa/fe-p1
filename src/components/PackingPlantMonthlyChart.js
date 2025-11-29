// src/components/PackingPlantMonthlyChart.js

import React from 'react';
import {
    ComposedChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
    CartesianGrid, Line, LabelList
} from 'recharts';

const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", 
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
];

const PackingPlantMonthlyChart = ({ monthlyReport }) => {

    if (!monthlyReport || monthlyReport.length === 0) {
        return (
            <div className="bg-white p-6 rounded-xl shadow-lg h-96">
                <h3 className="text-xl font-semibold mb-4 text-gray-700">Produksi Bulanan Packing Plant</h3>
                <p className="text-center text-gray-500 py-10">Tidak ada data bulanan Packing Plant yang ditemukan.</p>
            </div>
        );
    }
    
    // Siapkan data agar bulan ditampilkan sesuai urutan
    const sortedData = monthlyReport.sort((a, b) => a.month - b.month);

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg">
            <h3 className="text-xl font-semibold mb-4 text-gray-700">Produksi Bulanan Packing Plant</h3>
            
            <ResponsiveContainer width="100%" height={400}>
                <ComposedChart data={sortedData} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    
                    {/* Sumbu X: Bulan */}
                    <XAxis 
                        dataKey="month" 
                        tickFormatter={(m) => monthNames[m - 1]} // Konversi angka bulan ke nama
                        style={{ fontSize: '10px' }} 
                    />
                    
                    {/* Y-Axis Kiri (left): Untuk Produksi (Bar Chart) */}
                    <YAxis 
                        yAxisId="left" 
                        orientation="left" 
                        stroke="#000000"
                        label={{ value: 'Produksi (Ton)', angle: -90, position: 'insideLeft' }}
                        tickFormatter={(v) => v.toLocaleString()}
                        // Skala dinamis Ton Produksi
                        domain={[0, (dataMax) => Math.ceil(dataMax / 5000) * 5000 + 5000]} 
                    />
                    
                    {/* Y-Axis Kanan (right): Untuk RKAP (Line Chart) */}
                    <YAxis 
                        yAxisId="right" 
                        orientation="right" 
                        stroke="#000000"
                        label={{ value: 'Target RKAP (Ton)', angle: 90, position: 'insideRight' }}
                        // Skala dinamis RKAP
                        domain={[0, (dataMax) => Math.ceil(dataMax / 5000) * 5000 + 5000]} 
                        tickFormatter={(v) => v.toLocaleString()}
                    />
                    
                    <Tooltip 
                        formatter={(value, name) => [parseFloat(value).toFixed(0).toLocaleString(), name]} 
                        labelFormatter={(label) => `Bulan: ${monthNames[label - 1]}`}
                    />
                    <Legend wrapperStyle={{ paddingTop: '10px' }} />
                    
                    {/* 1. BAR CHART: Produksi */}
                    <Bar 
                        yAxisId="left" 
                        dataKey="total_produksi" 
                        name="Produksi" 
                        fill="#00BFFF" // Warna Biru Muda
                    >
                        <LabelList 
                            dataKey="total_produksi" 
                            position="top" 
                            formatter={(value) => parseFloat(value).toFixed(0)}
                            style={{ fontSize: '10px', fill: '#333' }}
                        />
                    </Bar>

                    {/* 2. LINE CHART: RKAP Bulanan */}
                    <Line 
                        yAxisId="right" 
                        type="linear"
                        dataKey="target_rkp_bulanan" 
                        name="RKAP" 
                        stroke="#FF8C00" // Warna Oranye Gelap
                        strokeWidth={2}
                        strokeDasharray="5 5" // Garis putus-putus
                        dot={{ r: 4, fill: '#FFFFFF', stroke: '#FF8C00', strokeWidth: 2 }} 
                    />
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
};

export default PackingPlantMonthlyChart;
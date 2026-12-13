const mongoose = require('mongoose');

const presupuestoSchema = new mongoose.Schema({
  mes: { type: String, required: true },
  saldoMensual: { type: Number, required: true },
  gastosFijos: [
    {
      nombre: { type: String, required: true },
      monto: { type: Number, required: true }
    }
  ],
  ahorros: [
    {
      categoria: { type: String, required: true },
      porcentaje: { type: Number, required: true }
    }
  ],
  gastosVariables: [
    {
      descripcion: { type: String, required: true },
      monto: { type: Number, required: true },
      fecha: { type: Date, default: Date.now }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('Presupuesto', presupuestoSchema);
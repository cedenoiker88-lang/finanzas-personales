require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Presupuesto = require('./models/Presupuesto');

const app = express();
app.use(cors());
app.use(express.json());

let conexionCacheada = null;

const conectarDB = async () => {
  if (mongoose.connection.readyState === 1) return;
  if (!conexionCacheada) {
    conexionCacheada = mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
  }
  await conexionCacheada;
};

app.use(async (req, res, next) => {
  try {
    await conectarDB();
    next();
  } catch (err) {
    conexionCacheada = null;
    res.status(500).json({ error: 'Error conectando a MongoDB', detalle: err.message });
  }
});

// GET: Obtener todos los presupuestos con cálculos completos
app.get('/api/presupuestos', async (req, res) => {
  try {
    const lista = await Presupuesto.find().sort({ createdAt: -1 });
    
    const resultados = lista.map((item) => {
      const totalGastosFijos = item.gastosFijos.reduce((acc, g) => acc + g.monto, 0);
      const saldoDisponible = item.saldoMensual - totalGastosFijos;
      
      const repartoAhorros = item.ahorros.map((a) => ({
        categoria: a.categoria,
        porcentaje: a.porcentaje,
        montoAsignado: Number(((saldoDisponible * a.porcentaje) / 100).toFixed(2))
      }));

      const totalAhorrado = repartoAhorros.reduce((acc, a) => acc + a.montoAsignado, 0);
      const libreInicial = Number((saldoDisponible - totalAhorrado).toFixed(2));
      
      const totalGastosVariables = (item.gastosVariables || []).reduce((acc, gv) => acc + gv.monto, 0);
      const saldoRestanteReal = Number((libreInicial - totalGastosVariables).toFixed(2));

      return {
        ...item.toObject(),
        resumen: {
          totalGastosFijos,
          saldoDisponible,
          repartoAhorros,
          totalAhorrado,
          libreInicial,
          totalGastosVariables,
          saldoRestanteReal
        }
      };
    });

    res.json(resultados);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST: Crear nuevo mes
app.post('/api/presupuestos', async (req, res) => {
  try {
    const nuevo = new Presupuesto(req.body);
    await nuevo.save();
    res.status(201).json(nuevo);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT: Editar un mes existente
app.put('/api/presupuestos/:id', async (req, res) => {
  try {
    const actualizado = await Presupuesto.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!actualizado) return res.status(404).json({ error: 'Registro no encontrado' });
    res.json(actualizado);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE: Eliminar un mes
app.delete('/api/presupuestos/:id', async (req, res) => {
  try {
    const eliminado = await Presupuesto.findByIdAndDelete(req.params.id);
    if (!eliminado) return res.status(404).json({ error: 'Registro no encontrado' });
    res.json({ mensaje: 'Eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST: Agregar un gasto variable diario a un mes específico
app.post('/api/presupuestos/:id/gastos-variables', async (req, res) => {
  try {
    const presupuesto = await Presupuesto.findById(req.params.id);
    if (!presupuesto) return res.status(404).json({ error: 'Mes no encontrado' });

    presupuesto.gastosVariables.push(req.body);
    await presupuesto.save();
    res.status(201).json(presupuesto);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE: Eliminar un gasto variable específico de un mes
app.delete('/api/presupuestos/:id/gastos-variables/:gastoId', async (req, res) => {
  try {
    const presupuesto = await Presupuesto.findById(req.params.id);
    if (!presupuesto) return res.status(404).json({ error: 'Mes no encontrado' });

    presupuesto.gastosVariables = presupuesto.gastosVariables.filter(
      (g) => g._id.toString() !== req.params.gastoId
    );
    await presupuesto.save();
    res.json(presupuesto);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`));
}

module.exports = app;
import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [presupuestos, setPresupuestos] = useState([]);
  const [editandoId, setEditandoId] = useState(null);

  const [mes, setMes] = useState('Diciembre 2026');
  const [saldoMensual, setSaldoMensual] = useState('');
  
  const [gastosFijos, setGastosFijos] = useState([
    { nombre: 'Renta (incluye agua e internet)', monto: '' },
    { nombre: 'Luz', monto: '' }
  ]);

  const [ahorros, setAhorros] = useState([
    { categoria: 'Fondo de emergencia', porcentaje: 20 },
    { categoria: 'Ahorro libre / Metas', porcentaje: 15 }
  ]);

  const [nuevosGastos, setNuevosGastos] = useState({});

  const API_URL = import.meta.env.VITE_API_URL || 'https://finanzas-personales-backend-ten.vercel.app/api/presupuestos';

  const cargarPresupuestos = async () => {
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      setPresupuestos(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error al cargar:', error);
    }
  };

  useEffect(() => {
    cargarPresupuestos();
  }, []);

  const limpiarFormulario = () => {
    setEditandoId(null);
    setMes('Diciembre 2026');
    setSaldoMensual('');
    setGastosFijos([
      { nombre: 'Renta (incluye agua e internet)', monto: '' },
      { nombre: 'Luz', monto: '' }
    ]);
    setAhorros([
      { categoria: 'Fondo de emergencia', porcentaje: 20 },
      { categoria: 'Ahorro libre / Metas', porcentaje: 15 }
    ]);
  };

  const saldoNum = Number(saldoMensual) || 0;
  const totalFijos = gastosFijos.reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
  const disponible = saldoNum - totalFijos;
  const totalPorcentajeAhorro = ahorros.reduce((acc, a) => acc + (Number(a.porcentaje) || 0), 0);
  const totalAhorrado = (disponible * totalPorcentajeAhorro) / 100;
  const libreParaGastar = disponible - totalAhorrado;

  const actualizarGasto = (index, campo, valor) => {
    const copia = [...gastosFijos];
    copia[index][campo] = valor;
    setGastosFijos(copia);
  };

  const agregarGasto = () => setGastosFijos([...gastosFijos, { nombre: '', monto: '' }]);
  const eliminarFilaGasto = (index) => setGastosFijos(gastosFijos.filter((_, i) => i !== index));

  const actualizarAhorro = (index, campo, valor) => {
    const copia = [...ahorros];
    copia[index][campo] = valor;
    setAhorros(copia);
  };

  const agregarAhorro = () => setAhorros([...ahorros, { categoria: '', porcentaje: 0 }]);
  const eliminarFilaAhorro = (index) => setAhorros(ahorros.filter((_, i) => i !== index));

  const iniciarEdicion = (p) => {
    setEditandoId(p._id);
    setMes(p.mes);
    setSaldoMensual(p.saldoMensual);
    setGastosFijos((p.gastosFijos || []).map((g) => ({ nombre: g.nombre, monto: g.monto })));
    setAhorros((p.ahorros || []).map((a) => ({ categoria: a.categoria, porcentaje: a.porcentaje })));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const guardarPresupuesto = async (e) => {
    e.preventDefault();
    if (!saldoMensual || saldoNum <= 0) {
      alert('Ingresa un saldo mensual válido');
      return;
    }

    const payload = {
      mes,
      saldoMensual: saldoNum,
      gastosFijos: gastosFijos
        .filter((g) => g.nombre.trim() !== '')
        .map((g) => ({ nombre: g.nombre, monto: Number(g.monto) || 0 })),
      ahorros: ahorros
        .filter((a) => a.categoria.trim() !== '')
        .map((a) => ({ categoria: a.categoria, porcentaje: Number(a.porcentaje) || 0 }))
    };

    try {
      const url = editandoId ? `${API_URL}/${editandoId}` : API_URL;
      const metodo = editandoId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        await cargarPresupuestos();
        limpiarFormulario();
        alert(editandoId ? '✅ Registro actualizado' : '✅ Presupuesto guardado');
      }
    } catch (error) {
      console.error('Error al guardar:', error);
    }
  };

  const eliminarPresupuesto = async (id) => {
    if (!confirm('¿Seguro que deseas eliminar este mes completo?')) return;
    try {
      const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (editandoId === id) limpiarFormulario();
        await cargarPresupuestos();
      }
    } catch (error) {
      console.error('Error al eliminar:', error);
    }
  };

  const manejarInputGastoVariable = (presupuestoId, campo, valor) => {
    setNuevosGastos({
      ...nuevosGastos,
      [presupuestoId]: {
        ...(nuevosGastos[presupuestoId] || { descripcion: '', monto: '' }),
        [campo]: valor
      }
    });
  };

  const registrarGastoVariable = async (e, presupuestoId) => {
    e.preventDefault();
    const datos = nuevosGastos[presupuestoId];
    if (!datos || !datos.descripcion.trim() || !datos.monto || Number(datos.monto) <= 0) {
      alert('Ingresa descripción y monto válido del gasto');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/${presupuestoId}/gastos-variables`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          descripcion: datos.descripcion,
          monto: Number(datos.monto)
        })
      });

      if (res.ok) {
        setNuevosGastos({
          ...nuevosGastos,
          [presupuestoId]: { descripcion: '', monto: '' }
        });
        await cargarPresupuestos();
      }
    } catch (error) {
      console.error('Error al registrar gasto:', error);
    }
  };

  const eliminarGastoVariable = async (presupuestoId, gastoId) => {
    try {
      const res = await fetch(`${API_URL}/${presupuestoId}/gastos-variables/${gastoId}`, {
        method: 'DELETE'
      });
      if (res.ok) await cargarPresupuestos();
    } catch (error) {
      console.error('Error al eliminar gasto:', error);
    }
  };

  return (
    <div className="contenedor">
      <h1>Control de Saldo y Ahorros</h1>

      <form onSubmit={guardarPresupuesto} className="tarjeta">
        <h2>{editandoId ? `Editando: ${mes}` : '1. Ingreso del Mes'}</h2>
        <div className="fila">
          <input
            type="text"
            placeholder="Mes (Ej: Diciembre 2026)"
            value={mes}
            onChange={(e) => setMes(e.target.value)}
            required
          />
          <input
            type="number"
            step="0.01"
            placeholder="Saldo mensual ($)"
            value={saldoMensual}
            onChange={(e) => setSaldoMensual(e.target.value)}
            required
          />
        </div>

        <h2>2. Gastos Fijos</h2>
        {gastosFijos.map((gasto, i) => (
          <div className="fila" key={i}>
            <input
              type="text"
              placeholder="Concepto"
              value={gasto.nombre}
              onChange={(e) => actualizarGasto(i, 'nombre', e.target.value)}
            />
            <input
              type="number"
              step="0.01"
              placeholder="Monto ($)"
              value={gasto.monto}
              onChange={(e) => actualizarGasto(i, 'monto', e.target.value)}
            />
            <button type="button" className="btn-eliminar-fila" onClick={() => eliminarFilaGasto(i)}>✕</button>
          </div>
        ))}
        <button type="button" className="btn-secundario" onClick={agregarGasto}>
          + Agregar otro gasto fijo
        </button>

        <h2>3. Reparto de Ahorros (% sobre lo disponible)</h2>
        {ahorros.map((ahorro, i) => (
          <div className="fila" key={i}>
            <input
              type="text"
              placeholder="Meta de ahorro"
              value={ahorro.categoria}
              onChange={(e) => actualizarAhorro(i, 'categoria', e.target.value)}
            />
            <input
              type="number"
              placeholder="%"
              value={ahorro.porcentaje}
              onChange={(e) => actualizarAhorro(i, 'porcentaje', e.target.value)}
            />
            <span className="monto-previo">
              ${disponible > 0 ? ((disponible * (Number(ahorro.porcentaje) || 0)) / 100).toFixed(2) : '0.00'}
            </span>
            <button type="button" className="btn-eliminar-fila" onClick={() => eliminarFilaAhorro(i)}>✕</button>
          </div>
        ))}
        <button type="button" className="btn-secundario" onClick={agregarAhorro}>
          + Agregar categoría de ahorro
        </button>

        <div className="resumen-vivo">
          <p><strong>Total Gastos Fijos:</strong> ${totalFijos.toFixed(2)}</p>
          <p><strong>Saldo Disponible:</strong> ${disponible.toFixed(2)}</p>
          <p><strong>Total Ahorrado ({totalPorcentajeAhorro}%):</strong> ${totalAhorrado > 0 ? totalAhorrado.toFixed(2) : '0.00'}</p>
          <p className="libre"><strong>Libre inicial para gastar:</strong> ${libreParaGastar.toFixed(2)}</p>
        </div>

        <button type="submit" className="btn-principal">
          {editandoId ? 'Actualizar Cambios' : 'Guardar Mes en Base de Datos'}
        </button>
        {editandoId && (
          <button type="button" className="btn-cancelar" onClick={limpiarFormulario}>
            Cancelar Edición
          </button>
        )}
      </form>

      <h2>Historial y Control Diario</h2>
      <div className="historial">
        {presupuestos.map((p) => {
          const inputActual = nuevosGastos[p._id] || { descripcion: '', monto: '' };
          const resumen = p.resumen || {};
          const enNegativo = Number(resumen.saldoRestanteReal || 0) < 0;

          return (
            <div className="tarjeta" key={p._id}>
              <div className="cabecera-tarjeta">
                <h3>{p.mes} — Ingreso: ${Number(p.saldoMensual || 0).toFixed(2)}</h3>
                <div className="acciones">
                  <button className="btn-editar" onClick={() => iniciarEdicion(p)}>Editar</button>
                  <button className="btn-borrar" onClick={() => eliminarPresupuesto(p._id)}>Eliminar</button>
                </div>
              </div>

              <p>
                <strong>Gastos fijos:</strong> ${Number(resumen.totalGastosFijos || 0).toFixed(2)} |{' '}
                <strong>Ahorrado:</strong> ${Number(resumen.totalAhorrado || 0).toFixed(2)}
              </p>

              <ul>
                {(resumen.repartoAhorros || []).map((a, idx) => (
                  <li key={idx}>{a.categoria} ({a.porcentaje}%): <strong>${Number(a.montoAsignado || 0).toFixed(2)}</strong></li>
                ))}
              </ul>

              <div className="caja-saldo-real">
                <p>Libre inicial: <strong>${Number(resumen.libreInicial || 0).toFixed(2)}</strong></p>
                <p>Gastado en el mes: <strong>-${Number(resumen.totalGastosVariables || 0).toFixed(2)}</strong></p>
                <p className={enNegativo ? 'alerta-roja' : 'libre'}>
                  Te queda en el bolsillo: ${Number(resumen.saldoRestanteReal || 0).toFixed(2)}
                </p>
              </div>

              <div className="seccion-gastos-diarios">
                <h4>Registrar gasto del día (descuenta de lo libre)</h4>
                <form className="fila" onSubmit={(e) => registrarGastoVariable(e, p._id)}>
                  <input
                    type="text"
                    placeholder="Ej: Almuerzo, gasolina..."
                    value={inputActual.descripcion}
                    onChange={(e) => manejarInputGastoVariable(p._id, 'descripcion', e.target.value)}
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="$"
                    value={inputActual.monto}
                    onChange={(e) => manejarInputGastoVariable(p._id, 'monto', e.target.value)}
                  />
                  <button type="submit" className="btn-agregar-gasto">+</button>
                </form>

                {p.gastosVariables && p.gastosVariables.length > 0 && (
                  <ul className="lista-gastos-variables">
                    {p.gastosVariables.map((gv) => (
                      <li key={gv._id}>
                        <span>{gv.descripcion} — <strong>${Number(gv.monto || 0).toFixed(2)}</strong></span>
                        <button
                          type="button"
                          className="btn-mini-borrar"
                          onClick={() => eliminarGastoVariable(p._id, gv._id)}
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default App;
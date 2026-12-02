import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Cono from './Cono';
import { CD2026_COURSE_ID } from '../../data/cognicionDiversa2026';
import './cognicion-diversa-2026.css';

// Tarjeta del seminario en «Ahora en el instituto» (portada del portal). Lleva
// la identidad del seminario —banda de profundidad, cono, IBM Plex— y no la
// paleta general del Instituto: así lo pide su norma gráfica.

const URL_PROGRAMA = 'https://www.institutocentrobioenergetica.com/cognicion-diversa-2026';

const TarjetaCD2026: React.FC<{ inscrito: boolean }> = ({ inscrito }) => {
  const navigate = useNavigate();
  return (
    <div className="cd26-tarjeta">
      <div className="cd26-tarjeta-banda">
        <Cono estado="integro" size={120} />
      </div>
      <div className="cd26-tarjeta-cuerpo">
        <span className="cd26-mono">Seminario · 3 al 6 de diciembre de 2026</span>
        <h3 className="cd26-tarjeta-titulo">Cognición Diversa <em>y Sistemas Predictivos</em></h3>
        <p className="cd26-tarjeta-texto">
          Cuatro jornadas en línea y en el Hotel Galería Plaza Reforma. Cada sesión queda grabada aquí al terminar.
        </p>
        <div className="cd26-tarjeta-acciones">
          <button type="button" className="cd26-tarjeta-boton" onClick={() => navigate(`/course/${CD2026_COURSE_ID}`)}>
            {inscrito ? 'Entrar a las sesiones' : 'Ver las sesiones'} <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <a className="cd26-mono cd26-tarjeta-enlace" href={URL_PROGRAMA} target="_blank" rel="noopener noreferrer">
            Programa completo
          </a>
        </div>
      </div>
    </div>
  );
};

export default TarjetaCD2026;

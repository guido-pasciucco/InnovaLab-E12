import { Button } from 'react-bootstrap'
import { BsArrowLeft } from 'react-icons/bs'
import { Link } from 'react-router-dom'
import './ButtonVolver.css'

export default function ButtonVolver({ link_volver }) {
  return (
    <div className="d-flex">
      <Button
        as={Link}
        to={link_volver}
        className="btn-volver"
        variant="none"
      >
        <BsArrowLeft className="icono-volver" />
        Volver
      </Button>
    </div>
  )
}
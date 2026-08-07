import { MotionConfig } from 'framer-motion'
import { LabProvider } from '@/lib/store'
import PatientRecord from '@/pages/PatientRecord'

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LabProvider>
        <PatientRecord />
      </LabProvider>
    </MotionConfig>
  )
}

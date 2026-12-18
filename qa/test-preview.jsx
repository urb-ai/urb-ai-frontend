import {createRoot} from 'react-dom/client'
import {MemoryRouter} from 'react-router-dom'
import CadPlans from '../src/pages/CadPlans'
createRoot(document.getElementById('root')).render(<MemoryRouter><CadPlans/></MemoryRouter>)

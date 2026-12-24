import {notFound} from 'next/navigation';
import OperationPage from '../../components/operation-page';
import {operationTitles} from '../../lib/operations';
export const instant=false;
export default async function Page({params}:{params:Promise<{module:string}>}){const {module}=await params;if(!operationTitles[module])notFound();return <OperationPage key={module} module={module}/>;}

import ReviewForm from '@/components/review-form';
export default async function ReviewPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{token?:string}>}){const [{id},{token}]=await Promise.all([params,searchParams]);return <ReviewForm orderId={id} token={token??''}/>}

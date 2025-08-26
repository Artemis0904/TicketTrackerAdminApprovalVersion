import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Loader2, UserCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

interface UserData {
  id: string;
  username: string;
  email: string;
  department: string;
  zone: string;
  created_at: string;
}

const ApproveUser = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [approved, setApproved] = useState(false);
  const [rejected, setRejected] = useState(false);

  const token = searchParams.get('token');
  const userId = searchParams.get('user_id');

  useEffect(() => {
    if (!token || !userId) {
      setError('Invalid approval link');
      setLoading(false);
      return;
    }

    fetchUserData();
  }, [token, userId]);

  const fetchUserData = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, email, department, zone, created_at, is_approved')
        .eq('id', userId)
        .single();

      if (error) {
        setError('User not found');
        return;
      }

      if (data.is_approved) {
        setApproved(true);
        setError('User has already been approved');
        return;
      }

      setUserData(data);
    } catch (err) {
      setError('Failed to fetch user data');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!userId) return;

    setApproving(true);
    try {
      // Call the approve_user function
      const { data, error } = await supabase.rpc('approve_user', {
        user_id_to_approve: userId
      });

      if (error) {
        throw error;
      }

      setApproved(true);
      toast({
        title: 'User Approved',
        description: 'The user has been approved and can now login.',
      });

      // Send approval email to user
      await sendApprovalEmail();
    } catch (err) {
      toast({
        title: 'Approval Failed',
        description: 'Failed to approve user. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async () => {
    if (!userId) return;

    setApproving(true);
    try {
      // For rejection, we could either delete the user or mark them as rejected
      // For now, we'll just show a rejection message
      setRejected(true);
      toast({
        title: 'User Rejected',
        description: 'The user registration has been rejected.',
      });
    } catch (err) {
      toast({
        title: 'Rejection Failed',
        description: 'Failed to reject user. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setApproving(false);
    }
  };

  const sendApprovalEmail = async () => {
    if (!userData) return;

    try {
      // You can implement email sending here
      // For now, we'll just log it
      console.log('Sending approval email to:', userData.email);
    } catch (err) {
      console.error('Failed to send approval email:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading user information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <CardTitle>Error</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/')} className="w-full">
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (approved) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <CardTitle>User Approved</CardTitle>
            <CardDescription>
              The user has been successfully approved and can now login to the system.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/')} className="w-full">
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (rejected) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <CardTitle>User Rejected</CardTitle>
            <CardDescription>
              The user registration has been rejected.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/')} className="w-full">
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-secondary/20 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <UserCheck className="h-12 w-12 text-primary mx-auto mb-4" />
          <CardTitle>Approve New User</CardTitle>
          <CardDescription>
            Review the user information below and decide whether to approve or reject their registration.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {userData && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Username</label>
                  <p className="text-lg font-semibold">{userData.username}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Email</label>
                  <p className="text-lg font-semibold">{userData.email}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Department</label>
                  <Badge variant="secondary" className="text-sm">
                    {userData.department.replace('_', ' ')}
                  </Badge>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Zone</label>
                  <p className="text-lg font-semibold">{userData.zone}</p>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Registration Date</label>
                <p className="text-sm text-muted-foreground">
                  {new Date(userData.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          )}

          <div className="flex gap-4 pt-4">
            <Button
              onClick={handleReject}
              disabled={approving}
              variant="destructive"
              className="flex-1"
            >
              {approving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <XCircle className="h-4 w-4 mr-2" />}
              Reject
            </Button>
            <Button
              onClick={handleApprove}
              disabled={approving}
              className="flex-1"
            >
              {approving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle className="h-4 w-4 mr-2" />}
              Approve
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ApproveUser;
